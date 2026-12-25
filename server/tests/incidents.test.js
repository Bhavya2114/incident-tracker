import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { Incident } from '../src/models/Incident.js';
import { IncidentEvent } from '../src/models/IncidentEvent.js';
import { Message } from '../src/models/Message.js';

const API = '/api/incidents';
const MISSING_ID = '507f1f77bcf86cd799439011';

const validIncident = {
  title: 'Payment page is down',
  description: 'Customers see an error at checkout',
  service: 'payments',
  severity: 'critical',
};

let mongo;

// Tests use a temporary database, never the one in .env.
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  await Promise.all([Incident.deleteMany(), IncidentEvent.deleteMany(), Message.deleteMany()]);
});

async function createIncident(overrides = {}) {
  const response = await request(app).post(API).send({ ...validIncident, ...overrides }).expect(201);
  return response.body.incident;
}

test('health check reports the database connection', async () => {
  const { body } = await request(app).get('/api/health').expect(200);
  assert.deepEqual(body, { status: 'ok', database: 'connected' });
});

test('creates an incident with default values and a timeline event', async () => {
  const incident = await createIncident();
  assert.equal(incident.status, 'open');
  assert.equal(incident.source, 'manual');
  assert.equal(incident.resolvedAt, null);

  const { body } = await request(app).get(`${API}/${incident._id}`).expect(200);
  assert.equal(body.incident.title, validIncident.title);
  assert.deepEqual(body.events.map((event) => event.type), ['created']);
});

test('rejects invalid incident data and names each wrong field', async () => {
  const { body } = await request(app)
    .post(API)
    .send({ title: 'Bad', description: { a: 1 }, severity: 'huge' })
    .expect(400);
  assert.deepEqual(Object.keys(body.error.fields).sort(), [
    'description',
    'service',
    'severity',
    'title',
  ]);
  assert.equal(await Incident.countDocuments(), 0);
});

test('rejects empty, malformed and unknown input', async () => {
  await request(app).post(API).expect(400);
  await request(app).post(API).send([]).expect(400);
  await request(app).post(API).type('json').send('{"title":').expect(400);
  await request(app).post(API).send({ ...validIncident, source: 'auto' }).expect(400);
});

test('filters, searches and paginates the list', async () => {
  await createIncident();
  await createIncident({ title: 'Cache is full (90%)', service: 'web', severity: 'small' });
  await createIncident({ title: 'Login is slow', service: 'auth', severity: 'small' });

  const small = await request(app).get(`${API}?severity=small&status=open`).expect(200);
  assert.equal(small.body.pagination.total, 2);

  // "(" has a special meaning in a regular expression, so it must be escaped.
  const search = await request(app).get(API).query({ search: 'FULL (' }).expect(200);
  assert.deepEqual(search.body.incidents.map((item) => item.service), ['web']);

  const page = await request(app).get(`${API}?page=2&limit=2`).expect(200);
  assert.deepEqual(page.body.pagination, { page: 2, limit: 2, total: 3, totalPages: 2 });
  assert.equal(page.body.incidents[0].service, 'payments');
});

test('rejects invalid list filters', async () => {
  for (const query of ['severity=huge', 'status=closed', 'page=0', 'limit=101', 'page=abc']) {
    await request(app).get(`${API}?${query}`).expect(400);
  }
});

test('edits an incident and records only the fields that changed', async () => {
  const incident = await createIncident();
  const { body } = await request(app)
    .patch(`${API}/${incident._id}`)
    .send({ title: incident.title, assignee: 'Rahul' })
    .expect(200);
  assert.equal(body.incident.assignee, 'Rahul');

  const details = await request(app).get(`${API}/${incident._id}`).expect(200);
  const messages = details.body.events.map((event) => event.message);
  assert.deepEqual(messages.slice(1), ['Updated assignee', 'Rahul was assigned and got a message']);
});

test('sends a message to the assigned engineer, which can be marked as read', async () => {
  const incident = await createIncident({ assignee: 'Asha' });
  const { body } = await request(app).get('/api/messages').expect(200);
  assert.equal(body.unreadCount, 1);
  assert.equal(body.messages[0].engineer, 'Asha');
  assert.equal(body.messages[0].incidentId, incident._id);

  await request(app).patch(`/api/messages/${body.messages[0]._id}/read`).expect(200);
  await request(app).patch(`/api/messages/${MISSING_ID}/read`).expect(404);
  const after = await request(app).get('/api/messages').expect(200);
  assert.equal(after.body.unreadCount, 0);

  await request(app).delete(`${API}/${incident._id}`).expect(204);
  assert.equal(await Message.countDocuments(), 0);
});

test('the edit API cannot change the status', async () => {
  const incident = await createIncident();
  await request(app).patch(`${API}/${incident._id}`).send({ status: 'resolved' }).expect(400);
});

test('adds a note to the end of the timeline', async () => {
  const incident = await createIncident();
  const { body } = await request(app)
    .post(`${API}/${incident._id}/notes`)
    .send({ message: '  Restarted the server  ' })
    .expect(201);
  assert.equal(body.event.type, 'note');
  assert.equal(body.event.incidentId, incident._id);
  assert.equal(body.event.message, 'Restarted the server');

  const details = await request(app).get(`${API}/${incident._id}`).expect(200);
  assert.equal(details.body.events.at(-1)._id, body.event._id);
});

test('accepts notes of 1 to 500 characters only', async () => {
  const incident = await createIncident();
  const url = `${API}/${incident._id}/notes`;

  for (const message of ['a', 'a'.repeat(500), ` ${'a'.repeat(500)} `]) {
    await request(app).post(url).send({ message }).expect(201);
  }

  await request(app).post(url).expect(400);
  const invalidBodies = [
    {},
    { message: '' },
    { message: '   ' },
    { message: 42 },
    { message: { $ne: '' } },
    { message: 'a'.repeat(501) },
    { message: 'Valid text', type: 'created' },
  ];
  for (const body of invalidBodies) {
    await request(app).post(url).send(body).expect(400);
  }
  assert.equal(await IncidentEvent.countDocuments({ type: 'note' }), 3);
});

test('cannot add a note to an invalid or missing incident', async () => {
  await request(app).post(`${API}/not-an-id/notes`).send({ message: 'Hello' }).expect(400);
  await request(app).post(`${API}/${MISSING_ID}/notes`).send({ message: 'Hello' }).expect(404);
  assert.equal(await IncidentEvent.countDocuments(), 0);
});

test('deletes an incident together with its timeline', async () => {
  const incident = await createIncident();
  await request(app).delete(`${API}/${incident._id}`).expect(204);
  await request(app).get(`${API}/${incident._id}`).expect(404);
  assert.equal(await IncidentEvent.countDocuments(), 0);
});

test('returns 400 for an invalid id and 404 for a missing incident', async () => {
  await request(app).get(`${API}/not-an-id`).expect(400);
  await request(app).get(`${API}/${MISSING_ID}`).expect(404);
  await request(app).patch(`${API}/${MISSING_ID}`).send({ assignee: 'Rahul' }).expect(404);
  await request(app).patch(`${API}/${MISSING_ID}/status`).send({ status: 'open' }).expect(404);
  await request(app).delete(`${API}/${MISSING_ID}`).expect(404);
  await request(app).get('/api/unknown').expect(404);
});
