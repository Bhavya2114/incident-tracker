import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { after, before, beforeEach, test } from 'node:test';

const PORT = 5099;
const URL = `http://localhost:${PORT}`;

let service;

before(async () => {
  service = spawn(process.execPath, ['server.js'], {
    cwd: import.meta.dirname,
    env: { ...process.env, PORT },
  });
  await once(service.stdout, 'data');
});

after(() => service.kill());

beforeEach(() => post('/repair'));

function post(path, body = {}) {
  return fetch(`${URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function getProblems() {
  const response = await fetch(`${URL}/health`);
  return (await response.json()).problems;
}

test('breaking the cache does not repair the database', async () => {
  await post('/break', { problem: 'database_down' });
  await post('/break', { problem: 'cache_full' });
  assert.deepEqual(await getProblems(), ['database_down', 'cache_full']);
  await post('/break', { problem: 'cache_stuck' });
  assert.deepEqual(await getProblems(), ['database_down', 'cache_full']);
});

test('each fix repairs only its own part', async () => {
  await post('/break', { problem: 'database_down' });
  await post('/break', { problem: 'cache_stuck' });

  await post('/clear-cache');
  assert.deepEqual(await getProblems(), ['database_down', 'cache_full']);
  await post('/restart-cache');
  assert.deepEqual(await getProblems(), ['database_down']);
  await post('/reconnect-database');
  assert.deepEqual(await getProblems(), []);
});
