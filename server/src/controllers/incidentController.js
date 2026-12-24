import * as incidentService from '../services/incidentService.js';

// Express 5 sends errors from async handlers to the error handler by itself,
// so these functions do not need try/catch.

export async function createIncident(req, res) {
  const incident = await incidentService.createIncident(req.body);
  res.status(201).json({ incident });
}

export async function listIncidents(req, res) {
  res.json(await incidentService.listIncidents(res.locals.filters));
}

export async function getIncident(req, res) {
  res.json(await incidentService.getIncidentWithEvents(req.params.id));
}

export async function updateIncident(req, res) {
  const incident = await incidentService.updateIncident(req.params.id, req.body);
  res.json({ incident });
}

export async function changeStatus(req, res) {
  const incident = await incidentService.changeStatus(req.params.id, req.body.status);
  res.json({ incident });
}

export async function addNote(req, res) {
  const event = await incidentService.addNote(req.params.id, req.body.message);
  res.status(201).json({ event });
}

export async function deleteIncident(req, res) {
  await incidentService.deleteIncident(req.params.id);
  res.status(204).end();
}
