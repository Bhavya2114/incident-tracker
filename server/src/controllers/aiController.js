import * as aiFixService from '../services/aiFixService.js';

export async function askAi(req, res) {
  res.json({ incident: await aiFixService.askAi(req.params.id) });
}

export async function approveSuggestion(req, res) {
  res.json({ incident: await aiFixService.approveSuggestion(req.params.id) });
}
