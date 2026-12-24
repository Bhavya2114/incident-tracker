import { useEffect } from 'react';
import { breakService, checkNow, repairService } from '../api/demoService.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IncidentTable from '../components/IncidentTable.jsx';
import { useAction } from '../hooks/useAction.js';
import { useFetch } from '../hooks/useFetch.js';
import { formatDate } from '../utils/format.js';

const REFRESH_INTERVAL_MS = 5000;

const PROBLEM_LABELS = {
  cache_full: 'Cache is full',
  database_down: 'Database is down',
  unreachable: 'Not responding',
};

const BREAK_BUTTONS = [
  { problem: 'cache_full', label: 'Fill the cache', result: 'Small. It is fixed automatically.' },
  {
    problem: 'cache_stuck',
    label: 'Fill and jam the cache',
    result: 'The automatic fix fails twice, then a person must help.',
  },
  {
    problem: 'database_down',
    label: 'Disconnect the database',
    result: 'Critical. It is never fixed automatically.',
  },
];

export default function ServiceHealthPage() {
  const { data, error, reload } = useFetch('/demo-service');

  // The server checks the service by itself, so keep this page up to date.
  useEffect(() => {
    const timer = setInterval(reload, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [reload]);

  const { run, busy, error: actionError } = useAction(async (action) => {
    await action();
    reload();
  });

  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <p>Loading…</p>;

  return (
    <>
      <h1>Service health</h1>
      <ErrorMessage error={actionError} />

      <section className="card">
        <h2>Demo service</h2>
        <LastCheck check={data.lastCheck} />
        <div className="actions">
          <button
            type="button"
            className="button button-primary"
            disabled={busy}
            onClick={() => run(checkNow)}
          >
            Check now
          </button>
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => run(repairService)}
          >
            Repair by hand
          </button>
        </div>
        <p className="muted">
          The server checks this service every 30 seconds. After a repair, mark the incident as
          resolved yourself.
        </p>
      </section>

      <section className="card">
        <h2>Break it on purpose</h2>
        <dl className="facts">
          {BREAK_BUTTONS.map(({ problem, label, result }) => (
            <div key={problem}>
              <dt>
                <button
                  type="button"
                  className="button button-danger"
                  disabled={busy}
                  onClick={() => run(() => breakService(problem))}
                >
                  {label}
                </button>
              </dt>
              <dd>{result}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card">
        <h2>Latest incidents found by health checks</h2>
        {data.recentIncidents.length > 0 ? (
          <IncidentTable incidents={data.recentIncidents} />
        ) : (
          <p className="muted">None yet. Break the service, then wait for the next check.</p>
        )}
      </section>
    </>
  );
}

function LastCheck({ check }) {
  if (!check.checkedAt) return <p>Waiting for the first check…</p>;

  const { problem, checkedAt } = check;
  return (
    <p aria-live="polite">
      <span className={`badge ${problem ? 'badge-critical' : 'badge-resolved'}`}>
        {problem ? PROBLEM_LABELS[problem] : 'Healthy'}
      </span>{' '}
      <span className="muted">Last checked {formatDate(checkedAt)}</span>
    </p>
  );
}
