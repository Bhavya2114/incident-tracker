import { Bell, CircleCheck, Search, Sparkles, ThumbsUp, Timer, Wrench, X } from 'lucide-react';
import { useNow } from '../hooks/useNow.js';
import { formatClock, formatDuration, formatTime } from '../utils/format.js';
import { getIncidentSteps } from '../utils/incidentSteps.js';

const ICONS = {
  found: Search,
  autoFix: Wrench,
  assigned: Bell,
  suggested: Sparkles,
  approved: ThumbsUp,
  fixed: CircleCheck,
};

const STATE_LABELS = { failed: 'Did not work', current: 'Now', waiting: 'Waiting' };

// Shows how far an automatic incident is, with a timer that stops when it is fixed.
export default function IncidentProgress({ incident, events }) {
  const steps = getIncidentSteps(incident, events);

  return (
    <section className="card">
      <div className="progress-header">
        <h2>Live progress: {incident.title}</h2>
        <IncidentTimer incident={incident} />
      </div>
      <ol className="progress">
        {steps.map(({ name, label, state, time }) => {
          const Icon = state === 'failed' ? X : ICONS[name];
          return (
            <li key={name} className={`progress-step progress-${state}`}>
              <span className="progress-icon">
                <Icon size={18} aria-hidden="true" />
              </span>
              <strong>{label}</strong>
              <span className="muted">
                {STATE_LABELS[state]}
                {state === 'failed' && ' · '}
                {(state === 'done' || state === 'failed') && time && formatTime(time)}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function IncidentTimer({ incident }) {
  const resolved = incident.status === 'resolved';
  const now = useNow(!resolved);
  const end = resolved ? new Date(incident.resolvedAt) : now;
  // The clocks of the server and the browser can differ a little, so never go below 0.
  const duration = Math.max(0, end - new Date(incident.createdAt));

  return (
    <span className={resolved ? 'timer timer-done' : 'timer'}>
      <Timer size={18} aria-hidden="true" />
      {resolved ? `Fixed in ${formatDuration(duration)}` : formatClock(duration)}
    </span>
  );
}
