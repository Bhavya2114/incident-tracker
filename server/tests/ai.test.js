import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import express from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { Incident } from '../src/models/Incident.js';
import { IncidentEvent } from '../src/models/IncidentEvent.js';
import { Message } from '../src/models/Message.js';
import { runHealthCheck } from '../src/services/healthCheckService.js';

const GOOD_ANSWER = {
  cause: 'The website lost its connection to the database.',
  explanation: 'Reconnecting opens it again.',
  fix: 'reconnect_database',
};

let mongo;
let fakeServer;
let problems;
let fixCalls;
let sendAiAnswer;
let aiRequest;

// One stand-in server for both the demo service and the AI, so tests are free and repeatable.
function startFakeServer() {
  const fake = express();
  fake.use(express.json());
  fake.get('/health', (req, res) => {
    res.status(problems.length ? 503 : 200).json({ problems });
  });
  fake.post('/reconnect-database', (req, res) => {
    fixCalls += 1;
    problems = problems.filter((problem) => problem !== 'database_down');
    res.status(204).end();
  });
  fake.post('/restart-cache', (req, res) => {
    fixCalls += 1;
    res.status(204).end();
  });
  fake.post('/chat/completions', (req, res) => {
    aiRequest = req;
    sendAiAnswer(res);
  });
  return new Promise((resolve) => {
    const server = fake.listen(0, () => resolve(server));
  });
}

function answerWith(answer) {
  const content = typeof answer === 'string' ? answer : JSON.stringify(answer);
  sendAiAnswer = (res) => res.json({ choices: [{ message: { content } }] });
}

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  fakeServer = await startFakeServer();
});

after(async () => {
  fakeServer?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  const url = `http://localhost:${fakeServer.address().port}`;
  Object.assign(env, {
    demoServiceUrl: url,
    healthChecksOn: true,
    aiApiUrl: url,
    aiApiKey: 'test-key',
    fixWaitMs: 0,
  });
  env.aiRequestsPerHour = 1000;
  await Promise.all([Incident.deleteMany(), IncidentEvent.deleteMany(), Message.deleteMany()]);
  fixCalls = 0;
  answerWith(GOOD_ANSWER);
});

async function breakDatabase() {
  problems = ['database_down'];
  await runHealthCheck();
  const incident = await Incident.findOne();
  return `/api/incidents/${incident._id}/ai-suggestion`;
}

test('saves the AI suggestion but does not run it', async () => {
  const url = await breakDatabase();
  const { body } = await request(app).post(url).expect(200);
  assert.equal(body.incident.aiSuggestion.fix, 'reconnect_database');
  assert.equal(body.incident.aiSuggestion.status, 'pending');
  assert.equal(body.incident.status, 'open');
  assert.equal(fixCalls, 0);
  assert.equal(aiRequest.headers.authorization, 'Bearer test-key');
});

test('runs the fix once after approval and resolves the incident', async () => {
  const url = await breakDatabase();
  await request(app).post(url).expect(200);

  const responses = await Promise.all([
    request(app).post(`${url}/approve`),
    request(app).post(`${url}/approve`),
  ]);
  assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
  assert.equal(fixCalls, 1);

  const incident = await Incident.findOne();
  assert.equal(incident.status, 'resolved');
  assert.equal(incident.aiSuggestion.status, 'worked');
});

test('a fix counts as working even if another part is still broken', async () => {
  const url = await breakDatabase();
  problems.push('cache_full');
  await request(app).post(url).expect(200);
  const { body } = await request(app).post(`${url}/approve`).expect(200);
  assert.equal(body.incident.aiSuggestion.status, 'worked');
  assert.equal(body.incident.status, 'resolved');
  assert.deepEqual(problems, ['cache_full']);
});

test('keeps the incident open when the approved fix does not work', async () => {
  answerWith({ ...GOOD_ANSWER, fix: 'restart_cache' });
  const url = await breakDatabase();
  await request(app).post(url).expect(200);
  const { body } = await request(app).post(`${url}/approve`).expect(200);
  assert.equal(body.incident.aiSuggestion.status, 'failed');
  assert.equal(body.incident.status, 'open');
  await request(app).post(`${url}/approve`).expect(409);
});

test('frees a fix that was interrupted, but not one that just started', async () => {
  const url = await breakDatabase();
  await request(app).post(url).expect(200);
  const setRunning = (startedAt) =>
    Incident.updateOne({}, { 'aiSuggestion.status': 'running', 'aiSuggestion.startedAt': startedAt });

  await setRunning(new Date());
  await runHealthCheck();
  assert.equal((await Incident.findOne()).aiSuggestion.status, 'running');
  await request(app).post(url).expect(409);

  await setRunning(new Date(Date.now() - 60 * 60 * 1000));
  await runHealthCheck();
  assert.equal((await Incident.findOne()).aiSuggestion.status, 'failed');
  await request(app).post(url).expect(200);
});

test('cannot approve when the AI found no suitable fix', async () => {
  answerWith({ ...GOOD_ANSWER, fix: 'none' });
  const url = await breakDatabase();
  await request(app).post(url).expect(200);
  await request(app).post(`${url}/approve`).expect(409);
  assert.equal(fixCalls, 0);
});

test('rejects answers that are not in the agreed format', async () => {
  const url = await breakDatabase();
  for (const answer of ['not json', {}, 'null', { ...GOOD_ANSWER, fix: 'delete_everything' }]) {
    answerWith(answer);
    await request(app).post(url).expect(502);
  }
  const incident = await Incident.findOne();
  assert.equal(incident.aiSuggestion, undefined);
});

test('writes a report only after the incident is resolved', async () => {
  const report = {
    summary: 'The shop could not show products.',
    cause: 'The database connection was lost.',
    resolution: 'An engineer reconnected the database.',
    prevention: ['Reconnect automatically', 'Alert sooner'],
  };
  await breakDatabase();
  const { _id } = await Incident.findOne();
  const url = `/api/incidents/${_id}/ai-report`;
  answerWith(report);
  await request(app).post(url).expect(409);

  problems = [];
  await runHealthCheck();
  const { body } = await request(app).post(url).expect(200);
  assert.deepEqual(body.incident.aiReport, report);
  assert.equal(await IncidentEvent.countDocuments({ type: 'ai_report' }), 1);

  answerWith({ ...report, prevention: 'not a list' });
  await request(app).post(url).expect(502);
  assert.equal((await Incident.findById(_id)).aiReport.summary, report.summary);
});

test('stops AI requests when the hourly limit is reached', async () => {
  const url = await breakDatabase();
  aiRequest = null;
  env.aiRequestsPerHour = 0;
  const { body } = await request(app).post(url).expect(429);
  assert.match(body.error.message, /Too many AI requests/);
  assert.equal(aiRequest, null);
});

test('explains a missing key, a wrong key and a used-up limit', async () => {
  const url = await breakDatabase();
  const ask = async (status) => (await request(app).post(url).expect(status)).body.error.message;

  sendAiAnswer = (res) => res.status(401).json({ error: { code: 401 } });
  assert.match(await ask(502), /key is not valid/);
  sendAiAnswer = (res) => res.json({ error: { code: 429 } });
  assert.match(await ask(503), /limit is reached/);
  env.aiApiKey = undefined;
  assert.match(await ask(503), /not set up/);
});

test('gives only advice for incidents that a person reported', async () => {
  problems = ['database_down'];
  const incident = await Incident.create({
    title: 'Payments are failing',
    description: 'Customers cannot pay by card',
    service: 'payments',
    severity: 'critical',
  });
  const url = `/api/incidents/${incident._id}`;
  const advice = { cause: 'The payment provider may be down.', steps: ['Check its status page'] };
  answerWith(advice);

  const { body } = await request(app).post(`${url}/ai-advice`).expect(200);
  assert.deepEqual(body.incident.aiAdvice, advice);
  assert.equal(body.incident.status, 'open');

  // The AI must not get the state or the fixes of the demo service, which is another service.
  const question = JSON.parse(aiRequest.body.messages[1].content);
  assert.equal(question.service, 'payments');
  assert.equal(question.serviceParts, undefined);
  assert.equal(question.availableFixes, undefined);

  await request(app).post(`${url}/ai-suggestion`).expect(409);
  await request(app).post(`${url}/ai-suggestion/approve`).expect(409);
  assert.equal(fixCalls, 0);

  answerWith({ ...advice, steps: [] });
  await request(app).post(`${url}/ai-advice`).expect(502);
  await Incident.updateOne({ _id: incident._id }, { status: 'resolved' });
  await request(app).post(`${url}/ai-advice`).expect(409);
});

test('gives no advice for incidents found by a health check', async () => {
  const url = await breakDatabase();
  await request(app).post(url.replace('ai-suggestion', 'ai-advice')).expect(409);
});
