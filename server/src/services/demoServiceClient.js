import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const TIMEOUT_MS = 10 * 1000;

function callDemoService(path, options) {
  return fetch(`${env.demoServiceUrl}${path}`, {
    ...options,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

// Returns the name of the current problem, or null when the service is healthy.
export async function findProblem() {
  try {
    const response = await callDemoService('/health');
    const { healthy, problem } = await response.json();
    return healthy ? null : problem;
  } catch {
    return 'unreachable';
  }
}

export async function sendCommand(path, body) {
  let response;
  try {
    response = await callDemoService(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    throw new AppError(503, 'The demo service is not responding. Try again in a minute');
  }

  if (!response.ok) {
    throw new AppError(502, 'The demo service could not do this');
  }
}
