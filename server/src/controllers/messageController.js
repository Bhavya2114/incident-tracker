import * as messageService from '../services/messageService.js';

export async function listMessages(req, res) {
  res.json(await messageService.listMessages());
}

export async function markAsRead(req, res) {
  res.json({ message: await messageService.markAsRead(req.params.id) });
}
