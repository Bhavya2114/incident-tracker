import { request } from './client.js';

export function createIncident(incident) {
  return request('/incidents', { method: 'POST', body: incident });
}

export function updateIncident(id, changes) {
  return request(`/incidents/${id}`, { method: 'PATCH', body: changes });
}

export function changeStatus(id, status) {
  return request(`/incidents/${id}/status`, { method: 'PATCH', body: { status } });
}

export function addNote(id, message) {
  return request(`/incidents/${id}/notes`, { method: 'POST', body: { message } });
}

export function deleteIncident(id) {
  return request(`/incidents/${id}`, { method: 'DELETE' });
}

export function askAi(id) {
  return request(`/incidents/${id}/ai-suggestion`, { method: 'POST' });
}

export function approveSuggestion(id) {
  return request(`/incidents/${id}/ai-suggestion/approve`, { method: 'POST' });
}

export function writeReport(id) {
  return request(`/incidents/${id}/ai-report`, { method: 'POST' });
}

export function askForAdvice(id) {
  return request(`/incidents/${id}/ai-advice`, { method: 'POST' });
}
