import { setTimeout as wait } from 'node:timers/promises';
import { env } from '../config/env.js';
import {
  CHECK_INTERVAL_MS,
  DEMO_SERVICE_NAME,
  FIX_TIME_LIMIT_MS,
  MAX_FIX_ATTEMPTS,
  MISSED_CHECKS_LIMIT,
  PROBLEMS,
} from '../constants/healthCheck.js';
import { Incident } from '../models/Incident.js';
import { IncidentEvent } from '../models/IncidentEvent.js';
import { AppError } from '../utils/AppError.js';
import { findProblems, getParts, sendCommand } from './demoServiceClient.js';
import { findFreeEngineer } from './engineerService.js';
import {
  addEvent,
  changeStatus,
  createIncident,
  resolveIncident,
  updateIncident,
} from './incidentService.js';

const MAX_INCIDENTS_SHOWN = 5;

let lastCheck = { problems: [], checkedAt: null };
let nextCheckAt = null;
let fixing = false;
let missedChecks = 0;
let currentCheck = null;

export function startHealthChecks() {
  const check = () => {
    nextCheckAt = Date.now() + CHECK_INTERVAL_MS;
    runHealthCheck().catch((error) => console.error('Health check failed:', error));
  };
  check();
  return setInterval(check, CHECK_INTERVAL_MS);
}

// If a check is already running, wait for it instead of starting a second one.
// This stops two checks from creating the same incident.
export async function runHealthCheck() {
  if (!env.healthChecksOn) {
    throw new AppError(409, 'Health checks are off here. The online app runs them');
  }
  currentCheck ??= checkDemoService().finally(() => {
    currentCheck = null;
  });
  return currentCheck;
}

// Runs a fix that an engineer approved. Returns true if the incident's problem is gone afterwards.
// It counts as a check, so a normal health check cannot run in the middle of it.
export async function runApprovedFix(incident, fix) {
  while (currentCheck) {
    await currentCheck.catch(() => {});
  }

  const fixRun = applyApprovedFix(incident, fix).finally(() => {
    currentCheck = null;
  });
  currentCheck = fixRun;
  return fixRun;
}

async function applyApprovedFix(incident, fix) {
  fixing = true;
  try {
    const worked = await applyFix(fix, incident.problem);
    if (worked) {
      await addEvent(incident._id, 'ai_fix', 'The fix worked. The problem is gone');
      await resolveIncident(incident._id);
    } else {
      await addEvent(incident._id, 'ai_fix', `The fix did not work: ${fix.label}`);
    }
    return worked;
  } finally {
    fixing = false;
  }
}

export async function getServiceHealth() {
  const [parts, recentIncidents, newestUnresolved] = await Promise.all([
    getParts(),
    Incident.find({ source: 'auto' }).sort({ createdAt: -1 }).limit(MAX_INCIDENTS_SHOWN),
    Incident.findOne({ source: 'auto', status: { $ne: 'resolved' } }).sort({ createdAt: -1 }),
  ]);
  // The page follows a problem that still exists. If there is none, it shows the last one.
  const currentIncident = newestUnresolved ?? recentIncidents[0] ?? null;
  const currentEvents = currentIncident
    ? await IncidentEvent.find({ incidentId: currentIncident._id }).sort({ createdAt: 1, _id: 1 })
    : [];
  // Null when this backend does not run the health checks.
  const secondsToNextCheck =
    nextCheckAt && Math.max(0, Math.ceil((nextCheckAt - Date.now()) / 1000));

  return {
    lastCheck,
    secondsToNextCheck,
    parts,
    fixing,
    recentIncidents,
    currentIncident,
    currentEvents,
  };
}

async function checkDemoService() {
  await failInterruptedFixes();
  const problems = await saveCheckResult();
  const unreachable = problems.includes('unreachable');

  missedChecks = unreachable ? missedChecks + 1 : 0;
  if (unreachable && missedChecks < MISSED_CHECKS_LIMIT) return;

  // Without an answer, we cannot know which of the older problems are gone.
  if (!unreachable) await resolveGoneProblems(problems);

  for (const problem of problems) {
    await handleProblem(problem);
  }
}

// If the server restarts during an approved fix, nothing else would end its "running" status,
// and the engineer could not ask the AI again.
async function failInterruptedFixes() {
  const interrupted = {
    'aiSuggestion.status': 'running',
    'aiSuggestion.startedAt': { $not: { $gt: new Date(Date.now() - FIX_TIME_LIMIT_MS) } },
  };
  for (const { _id } of await Incident.find(interrupted)) {
    await Incident.updateOne({ _id, ...interrupted }, { 'aiSuggestion.status': 'failed' });
    await addEvent(_id, 'ai_fix', 'The fix was interrupted, so its result is not known');
  }
}

// Resolves incidents whose problem no longer exists, for example after a person repaired it.
async function resolveGoneProblems(currentProblems) {
  const incidents = await Incident.find({
    source: 'auto',
    status: { $ne: 'resolved' },
    problem: { $nin: currentProblems },
  });

  for (const incident of incidents) {
    await addEvent(incident._id, 'repaired', 'The health check no longer finds this problem');
    await resolveIncident(incident._id);
  }
}

async function saveCheckResult() {
  const problems = await findProblems();
  lastCheck = { problems, checkedAt: new Date() };
  return problems;
}

async function handleProblem(problem) {
  const { fix, ...details } = PROBLEMS[problem];

  // The same problem gets one incident, not a new one at every check.
  const incident =
    (await Incident.findOne({ source: 'auto', problem, status: { $ne: 'resolved' } })) ??
    (await createIncident({
      ...details,
      service: DEMO_SERVICE_NAME,
      source: 'auto',
      problem,
      // Call an engineer at once when there is no automatic fix.
      assignee: fix ? '' : await findFreeEngineer(),
    }));

  // An incident that is already critical has been left for a person.
  if (fix && incident.severity !== 'critical') {
    fixing = true;
    try {
      await tryToFix(incident, fix);
    } finally {
      fixing = false;
    }
  }
}

async function tryToFix(incident, fix) {
  if (incident.status === 'open') {
    await changeStatus(incident._id, 'investigating');
  }

  for (let attempt = 1; attempt <= MAX_FIX_ATTEMPTS; attempt += 1) {
    await addEvent(
      incident._id,
      'auto_fix',
      `Automatic fix ${attempt} of ${MAX_FIX_ATTEMPTS}: ${fix.label}`,
    );

    if (await applyFix(fix, incident.problem)) {
      await addEvent(incident._id, 'auto_fix', 'Fixed automatically. The problem is gone');
      await Incident.updateOne({ _id: incident._id }, { fixedAutomatically: true });
      await changeStatus(incident._id, 'resolved');
      return;
    }
  }

  await Incident.updateOne({ _id: incident._id }, { severity: 'critical' });
  await addEvent(
    incident._id,
    'auto_fix',
    'The automatic fix did not work. Severity is now critical and an engineer must fix this',
  );
  if (!incident.assignee) {
    await updateIncident(incident._id, { assignee: await findFreeEngineer() });
  }
}

// Returns true only if a new health check no longer finds this problem.
// Another part may still be broken: that problem has its own incident.
async function applyFix(fix, problem) {
  try {
    await sendCommand(fix.path);
  } catch {
    return false;
  }
  await wait(env.fixWaitMs);
  const problems = await saveCheckResult();
  return !problems.includes(problem) && !problems.includes('unreachable');
}
