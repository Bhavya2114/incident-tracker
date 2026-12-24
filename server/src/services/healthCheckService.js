import {
  CHECK_INTERVAL_MS,
  DEMO_SERVICE_NAME,
  MAX_FIX_ATTEMPTS,
  MISSED_CHECKS_LIMIT,
  PROBLEMS,
} from '../constants/healthCheck.js';
import { Incident } from '../models/Incident.js';
import { findProblem, sendCommand } from './demoServiceClient.js';
import { addEvent, changeStatus, createIncident } from './incidentService.js';

const MAX_INCIDENTS_SHOWN = 5;

let lastCheck = { problem: null, checkedAt: null };
let missedChecks = 0;
let currentCheck = null;

export function startHealthChecks() {
  const check = () =>
    runHealthCheck().catch((error) => console.error('Health check failed:', error));
  check();
  return setInterval(check, CHECK_INTERVAL_MS);
}

// If a check is already running, wait for it instead of starting a second one.
// This stops two checks from creating the same incident.
export function runHealthCheck() {
  currentCheck ??= checkDemoService().finally(() => {
    currentCheck = null;
  });
  return currentCheck;
}

export async function getServiceHealth() {
  const recentIncidents = await Incident.find({ source: 'auto' })
    .sort({ createdAt: -1 })
    .limit(MAX_INCIDENTS_SHOWN);
  return { lastCheck, recentIncidents };
}

async function checkDemoService() {
  const problem = await saveCheckResult();

  missedChecks = problem === 'unreachable' ? missedChecks + 1 : 0;
  const waitForNextCheck = problem === 'unreachable' && missedChecks < MISSED_CHECKS_LIMIT;

  if (problem && !waitForNextCheck) {
    await handleProblem(problem);
  }
}

async function saveCheckResult() {
  const problem = await findProblem();
  lastCheck = { problem, checkedAt: new Date() };
  return problem;
}

async function handleProblem(problem) {
  const { fix, ...details } = PROBLEMS[problem];

  // The same problem gets one incident, not a new one at every check.
  const incident =
    (await Incident.findOne({ source: 'auto', problem, status: { $ne: 'resolved' } })) ??
    (await createIncident({ ...details, service: DEMO_SERVICE_NAME, source: 'auto', problem }));

  // An incident that is already critical has been left for a person.
  if (fix && incident.severity !== 'critical') {
    await tryToFix(incident, fix);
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

    if (await applyFix(fix)) {
      await addEvent(incident._id, 'auto_fix', 'Fixed automatically. The service is healthy again');
      await changeStatus(incident._id, 'resolved');
      return;
    }
  }

  await Incident.updateOne({ _id: incident._id }, { severity: 'critical' });
  await addEvent(
    incident._id,
    'auto_fix',
    'The automatic fix did not work. Severity is now critical and a person must fix this',
  );
}

// Returns true only if a new health check shows that the fix worked.
async function applyFix(fix) {
  try {
    await sendCommand(fix.path);
  } catch {
    return false;
  }
  return (await saveCheckResult()) === null;
}
