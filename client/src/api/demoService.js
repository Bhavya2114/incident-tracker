import { request } from './client.js';

export function checkNow() {
  return request('/demo-service/check', { method: 'POST' });
}

export function breakService(problem) {
  return request('/demo-service/break', { method: 'POST', body: { problem } });
}
