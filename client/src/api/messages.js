import { request } from './client.js';

export function markAsRead(id) {
  return request(`/messages/${id}/read`, { method: 'PATCH' });
}
