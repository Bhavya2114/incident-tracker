import * as aiService from '../services/aiService.js';

export async function askAi(req, res) {
  res.json({ incident: await aiService.askAi(req.params.id) });
}

export async function approveSuggestion(req, res) {
  res.json({ incident: await aiService.approveSuggestion(req.params.id) });
}

export async function writeReport(req, res) {
  res.json({ incident: await aiService.writeReport(req.params.id) });
}

export async function giveAdvice(req, res) {
  res.json({ incident: await aiService.giveAdvice(req.params.id) });
}
