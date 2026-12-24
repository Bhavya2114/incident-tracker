import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { Incident } from '../src/models/Incident.js';

const HOUR = 60 * 60 * 1000;

let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(() => Incident.deleteMany());

function buildIncident(overrides) {
  return { title: 'Test incident', description: 'Test', service: 'web', severity: 'small', ...overrides };
}

test('an empty dashboard has zero counts and no average', async () => {
  const { body } = await request(app).get('/api/dashboard').expect(200);
  assert.deepEqual(body, {
    statusCounts: { open: 0, investigating: 0, resolved: 0 },
    unresolvedBySeverity: { small: 0, medium: 0, critical: 0 },
    averageFixTimeMs: null,
    overdueIncidents: [],
  });
});

test('counts incidents and averages the fix time', async () => {
  const createdAt = new Date(Date.now() - 10 * HOUR);
  const resolvedAfter = (hours) => new Date(createdAt.getTime() + hours * HOUR);
  await Incident.create([
    buildIncident({ createdAt, status: 'resolved', resolvedAt: resolvedAfter(1) }),
    buildIncident({ createdAt, status: 'resolved', resolvedAt: resolvedAfter(3) }),
    buildIncident({ status: 'investigating', severity: 'medium' }),
    buildIncident(),
  ]);

  const { body } = await request(app).get('/api/dashboard').expect(200);
  assert.deepEqual(body.statusCounts, { open: 1, investigating: 1, resolved: 2 });
  assert.deepEqual(body.unresolvedBySeverity, { small: 1, medium: 1, critical: 0 });
  assert.equal(body.averageFixTimeMs, 2 * HOUR);
});

test('only old, unresolved critical incidents are overdue', async () => {
  const old = new Date(Date.now() - 2 * HOUR);
  await Incident.create([
    buildIncident({ title: 'Old critical', severity: 'critical', createdAt: old }),
    buildIncident({ title: 'New critical', severity: 'critical' }),
    buildIncident({ title: 'Old medium', severity: 'medium', createdAt: old }),
    buildIncident({
      title: 'Fixed critical',
      severity: 'critical',
      status: 'resolved',
      createdAt: old,
      resolvedAt: new Date(),
    }),
  ]);

  const dashboard = await request(app).get('/api/dashboard').expect(200);
  assert.deepEqual(dashboard.body.overdueIncidents.map((item) => item.title), ['Old critical']);

  const list = await request(app).get('/api/incidents').expect(200);
  const overdue = list.body.incidents.filter((item) => item.isOverdue);
  assert.deepEqual(overdue.map((item) => item.title), ['Old critical']);
});
