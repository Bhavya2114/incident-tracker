import { FIXES } from '../constants/healthCheck.js';
import { Incident } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';
import { askForAdvice, askForReport, askForSuggestion } from './aiClient.js';
import { getParts } from './demoServiceClient.js';
import { runApprovedFix } from './healthCheckService.js';
import { addEvent, findIncident, getIncidentWithEvents } from './incidentService.js';

// Asks the AI for a cause and a fix, and saves the answer. It does not run anything.
export async function askAi(id) {
  const { incident, events } = await getIncidentWithEvents(id);
  if (incident.source !== 'auto' || incident.status === 'resolved') {
    throw new AppError(409, 'AI can only help with unresolved incidents found by a health check');
  }

  const suggestion = await askForSuggestion({ incident, events, parts: await getParts() });
  const fixLabel = suggestion.fix && FIXES[suggestion.fix].label;

  // The AI can take a while, so check that nobody resolved the incident or started a fix.
  const updated = await Incident.findOneAndUpdate(
    { _id: id, status: { $ne: 'resolved' }, 'aiSuggestion.status': { $ne: 'running' } },
    { aiSuggestion: { ...suggestion, fixLabel } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!updated) {
    throw new AppError(409, 'The incident changed while the AI was working. Refresh the page');
  }

  await addEvent(id, 'ai_suggestion', `AI suggested: ${fixLabel ?? 'no suitable fix'}`);
  return updated;
}

// Asks the AI for advice about an incident that a person reported. A person must do the steps,
// because the app is not connected to that service.
export async function giveAdvice(id) {
  const { incident, events } = await getIncidentWithEvents(id);
  if (incident.source !== 'manual' || incident.status === 'resolved') {
    throw new AppError(409, 'AI advice is only for unresolved incidents that a person reported');
  }

  const aiAdvice = await askForAdvice({ incident, events });
  const updated = await Incident.findOneAndUpdate(
    { _id: id, status: { $ne: 'resolved' } },
    { aiAdvice },
    { returnDocument: 'after', runValidators: true },
  );
  if (!updated) {
    throw new AppError(409, 'The incident changed while the AI was working. Refresh the page');
  }

  await addEvent(id, 'ai_suggestion', 'AI suggested steps to try');
  return updated;
}

// Asks the AI to write a short report about a resolved incident, and saves it.
export async function writeReport(id) {
  const { incident, events } = await getIncidentWithEvents(id);
  if (incident.status !== 'resolved') {
    throw new AppError(409, 'A report can be written only after the incident is resolved');
  }

  incident.aiReport = await askForReport({ incident, events });
  await incident.save();
  await addEvent(id, 'ai_report', 'AI wrote the incident report');
  return incident;
}

// Runs the suggested fix. This is the only way an AI suggestion can reach the service.
export async function approveSuggestion(id) {
  // Changing "pending" to "running" in one step stops two clicks from running it twice.
  const incident = await Incident.findOneAndUpdate(
    {
      _id: id,
      status: { $ne: 'resolved' },
      'aiSuggestion.status': 'pending',
      'aiSuggestion.fix': { $in: Object.keys(FIXES) },
    },
    { 'aiSuggestion.status': 'running', 'aiSuggestion.startedAt': new Date() },
  );
  if (!incident) {
    await findIncident(id);
    throw new AppError(409, 'There is no suggested fix to approve');
  }

  const fix = FIXES[incident.aiSuggestion.fix];
  let worked = false;
  try {
    await addEvent(id, 'ai_fix', `An engineer approved the AI suggestion: ${fix.label}`);
    worked = await runApprovedFix(incident, fix);
  } finally {
    await Incident.updateOne({ _id: id }, { 'aiSuggestion.status': worked ? 'worked' : 'failed' });
  }
  return findIncident(id);
}
