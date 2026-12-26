// Works out the steps of an automatic incident from its timeline.
// Each step is "done", "failed", "current" (happening now) or "waiting".
export function getIncidentSteps(incident, events) {
  const { status, severity, aiSuggestion, resolvedAt } = incident;
  const resolved = status === 'resolved';
  const findTime = (type) => events.findLast((event) => event.type === type)?.createdAt;

  const autoFixAt = findTime('auto_fix');
  const assignedAt = findTime('assigned');
  const steps = [{ name: 'found', label: 'Problem found', state: 'done', time: findTime('created') }];

  if (autoFixAt) {
    // After 2 failed fixes, the server makes the incident critical.
    const finished = resolved ? 'done' : 'waiting';
    const state = severity === 'critical' ? 'failed' : finished;
    steps.push({ name: 'autoFix', label: 'Automatic fix', state, time: autoFixAt });
  }

  if (assignedAt) {
    steps.push({ name: 'assigned', label: 'Engineer messaged', state: 'done', time: assignedAt });
    steps.push({
      name: 'suggested',
      label: 'AI suggests a fix',
      state: aiSuggestion ? 'done' : 'waiting',
      time: findTime('ai_suggestion'),
    });
    steps.push({ name: 'approved', label: 'Engineer approves', ...getApproval(aiSuggestion, findTime) });
  }

  steps.push({ name: 'fixed', label: 'Fixed', state: resolved ? 'done' : 'waiting', time: resolvedAt });

  // The service can recover without a fix, for example after a restart, so some steps may never happen.
  if (resolved) return steps.filter((step) => step.state !== 'waiting');

  const current = steps.find((step) => step.state === 'waiting');
  return steps.map((step) => (step === current ? { ...step, state: 'current' } : step));
}

function getApproval(aiSuggestion, findTime) {
  if (!aiSuggestion || aiSuggestion.status === 'pending') return { state: 'waiting' };
  const state = aiSuggestion.status === 'failed' ? 'failed' : 'done';
  return { state, time: findTime('ai_fix') };
}
