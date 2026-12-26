import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import express from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ENGINEERS } from '../src/constants/engineers.js';
import { Incident } from '../src/models/Incident.js';
import { IncidentEvent } from '../src/models/IncidentEvent.js';
import { Message } from '../src/models/Message.js';
import { runHealthCheck } from '../src/services/healthCheckService.js';

let mongo;
let fakeService;
let problems;
let fixWorks;
let fixCalls;

// A stand-in for the demo service, so each test controls its health.
function startFakeService() {
  const fake = express();
  fake.get('/health', (req, res) => {
    res.status(problems.length ? 503 : 200).json({ problems });
  });
  fake.post('/clear-cache', (req, res) => {
    fixCalls += 1;
    if (fixWorks) problems = problems.filter((problem) => problem !== 'cache_full');
    res.status(204).end();
  });
  return new Promise((resolve) => {
    const server = fake.listen(0, () => resolve(server));
  });
}

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  fakeService = await startFakeService();
});

after(async () => {
  fakeService?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  env.demoServiceUrl = `http://localhost:${fakeService.address().port}`;
  env.healthChecksOn = true;
  env.fixWaitMs = 0;
  problems = [];
  fixWorks = true;
  fixCalls = 0;
  await Promise.all([Incident.deleteMany(), IncidentEvent.deleteMany(), Message.deleteMany()]);
  await runHealthCheck();
});

test('a healthy service creates no incident', async () => {
  assert.equal(await Incident.countDocuments(), 0);
  const { body } = await request(app).get('/api/demo-service').expect(200);
  assert.deepEqual(body.lastCheck.problems, []);
  assert.ok(body.lastCheck.checkedAt);
});

test('fixes a small problem and resolves its incident', async () => {
  problems = ['cache_full'];
  await runHealthCheck();

  const incidents = await Incident.find();
  assert.equal(incidents.length, 1);
  assert.equal(incidents[0].source, 'auto');
  assert.equal(incidents[0].severity, 'small');
  assert.equal(incidents[0].status, 'resolved');
  assert.equal(incidents[0].fixedAutomatically, true);
  assert.equal(fixCalls, 1);
  assert.equal(await IncidentEvent.countDocuments({ message: /^Fixed automatically/ }), 1);
});

test('makes the incident critical after 2 failed fixes, then leaves it alone', async () => {
  problems = ['cache_full'];
  fixWorks = false;
  await runHealthCheck();
  await runHealthCheck();

  const incidents = await Incident.find();
  assert.equal(incidents.length, 1);
  assert.equal(incidents[0].severity, 'critical');
  assert.equal(incidents[0].status, 'investigating');
  assert.equal(fixCalls, 2);
  assert.ok(ENGINEERS.includes(incidents[0].assignee));
  assert.equal(await Message.countDocuments(), 1);
});

test('resolves the incident when the problem is gone, and can fix the next one', async () => {
  problems = ['cache_full'];
  fixWorks = false;
  await runHealthCheck();
  problems = [];
  await runHealthCheck();
  const repaired = await Incident.findOne({ status: 'resolved', severity: 'critical' });
  assert.equal(repaired.fixedAutomatically, false);

  problems = ['cache_full'];
  fixWorks = true;
  await runHealthCheck();
  assert.equal(await Incident.countDocuments({ status: 'resolved', severity: 'small' }), 1);
  assert.equal(await Incident.countDocuments(), 2);
});

test('never tries to fix a critical problem', async () => {
  problems = ['database_down'];
  await runHealthCheck();

  const [incident] = await Incident.find();
  assert.equal(incident.severity, 'critical');
  assert.equal(incident.status, 'open');
  assert.equal(fixCalls, 0);

  const [message] = await Message.find();
  assert.equal(message.engineer, incident.assignee);
});

test('handles two problems at the same time without mixing them up', async () => {
  problems = ['database_down'];
  await runHealthCheck();
  problems = ['database_down', 'cache_full'];
  await runHealthCheck();

  const database = await Incident.findOne({ problem: 'database_down' });
  const cache = await Incident.findOne({ problem: 'cache_full' });
  assert.equal(database.status, 'open');
  assert.equal(cache.status, 'resolved');
  assert.equal(cache.severity, 'small');
  assert.deepEqual(problems, ['database_down']);

  // The page follows the problem that still exists, not the newer one that is fixed.
  const { body } = await request(app).get('/api/demo-service').expect(200);
  assert.equal(body.currentIncident._id, String(database._id));
  assert.ok(body.currentEvents.every((event) => event.incidentId === String(database._id)));
});

test('calls the engineer with the fewest unresolved incidents', async () => {
  const [busy, free] = ENGINEERS;
  await Incident.create({
    title: 'Other work',
    description: 'Test',
    service: 'web',
    severity: 'medium',
    assignee: busy,
  });
  problems = ['database_down'];
  await runHealthCheck();
  const incident = await Incident.findOne({ source: 'auto' });
  assert.equal(incident.assignee, free);
});

test('checks that run at the same time create only one incident', async () => {
  problems = ['database_down'];
  await Promise.all([runHealthCheck(), runHealthCheck(), runHealthCheck()]);
  assert.equal(await Incident.countDocuments(), 1);
});

test('reports an unreachable service only after 3 missed checks', async () => {
  env.demoServiceUrl = 'http://localhost:1';
  await runHealthCheck();
  await runHealthCheck();
  assert.equal(await Incident.countDocuments(), 0);

  await runHealthCheck();
  const [incident] = await Incident.find();
  assert.equal(incident.title, 'Demo service is not responding');
});

test('rejects unknown problems and explains when the service is down', async () => {
  await request(app).post('/api/demo-service/break').send({ problem: 'rm -rf' }).expect(400);

  env.demoServiceUrl = 'http://localhost:1';
  const { body } = await request(app)
    .post('/api/demo-service/break')
    .send({ problem: 'cache_full' })
    .expect(503);
  assert.match(body.error.message, /not responding/);
});

test('does not check the service when health checks are off', async () => {
  problems = ['database_down'];
  env.healthChecksOn = false;
  try {
    await request(app).post('/api/demo-service/check').expect(409);
    assert.equal(await Incident.countDocuments(), 0);
  } finally {
    env.healthChecksOn = true;
  }
});
