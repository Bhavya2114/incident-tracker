import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const TIMEOUT_MS = 10 * 1000;

// The page asks for the live state every 2 seconds, so it cannot wait long.
const LIVE_TIMEOUT_MS = 2 * 1000;

function callDemoService(path, options, timeoutMs = TIMEOUT_MS) {
  return fetch(`${env.demoServiceUrl}${path}`, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

// Returns the live state of each part, or null when the service does not answer quickly.
export async function getParts() {
  try {
    const response = await callDemoService('/health', {}, LIVE_TIMEOUT_MS);
    const { parts } = await response.json();
    return parts ?? null;
  } catch {
    return null;
  }
}

// Returns the names of all current problems. The list is empty when the service is healthy.
export async function findProblems() {
  try {
    const response = await callDemoService('/health');
    const { problems } = await response.json();
    return Array.isArray(problems) ? problems : ['unreachable'];
  } catch {
    return ['unreachable'];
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
