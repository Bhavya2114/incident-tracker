import { useEffect } from 'react';
import { breakService, checkNow, repairService } from '../api/demoService.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IncidentTable from '../components/IncidentTable.jsx';
import LiveActivity from '../components/LiveActivity.jsx';
import ServiceMap from '../components/ServiceMap.jsx';
import ShopPreview from '../components/ShopPreview.jsx';
import { useAction } from '../hooks/useAction.js';
import { useFetch } from '../hooks/useFetch.js';

const REFRESH_INTERVAL_MS = 2000;

const BREAK_OPTIONS = [
  {
    problem: 'cache_full',
    label: 'Fill the cache',
    result: 'The shop becomes slow. The app clears the cache by itself.',
  },
  {
    problem: 'cache_stuck',
    label: 'Fill and jam the cache',
    result: 'Clearing the cache fails twice, so a person must repair it.',
  },
  {
    problem: 'database_down',
    label: 'Disconnect the database',
    result: 'The shop stops working. The app never tries to fix this alone.',
  },
];

export default function ServiceHealthPage() {
  const { data, error, reload } = useFetch('/demo-service');

  // The server checks and fixes the service by itself, so keep this page up to date.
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

  const { parts, fixing, secondsToNextCheck, recentIncidents, latestEvents } = data;

  return (
    <>
      <h1>Service health</h1>
      <ErrorMessage error={actionError} />

      <StatusBanner parts={parts} fixing={fixing} secondsToNextCheck={secondsToNextCheck}>
        <button type="button" className="button" disabled={busy} onClick={() => run(checkNow)}>
          Check now
        </button>
        <button type="button" className="button" disabled={busy} onClick={() => run(repairService)}>
          Repair by hand
        </button>
      </StatusBanner>

      <div className="columns">
        <section className="card">
          <h2>Inside the demo service</h2>
          <ServiceMap parts={parts} />
        </section>
        <section className="card">
          <h2>What customers see</h2>
          <ShopPreview websiteStatus={parts?.website.status} />
        </section>
      </div>

      <div className="columns">
        <section className="card">
          <h2>Break it on purpose</h2>
          <ul className="break-list">
            {BREAK_OPTIONS.map(({ problem, label, result }) => (
              <li key={problem}>
                <button
                  type="button"
                  className="button button-danger"
                  disabled={busy}
                  onClick={() => run(() => breakService(problem))}
                >
                  {label}
                </button>
                <p className="muted">{result}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2>What the app is doing</h2>
          <LiveActivity incident={recentIncidents[0]} events={latestEvents} fixing={fixing} />
        </section>
      </div>

      {recentIncidents.length > 0 && (
        <section>
          <h2>Latest incidents found by health checks</h2>
          <IncidentTable incidents={recentIncidents} />
        </section>
      )}
    </>
  );
}

function StatusBanner({ parts, fixing, secondsToNextCheck, children }) {
  const { tone, text } = describeStatus(parts, fixing);
  return (
    <div className={`banner banner-${tone}`}>
      <div role="status">
        <strong>{text}</strong>
      </div>
      <span>Next check in {secondsToNextCheck} s</span>
      <div className="banner-actions">{children}</div>
    </div>
  );
}

function describeStatus(parts, fixing) {
  if (fixing) return { tone: 'warning', text: 'Trying to fix the service…' };
  if (!parts) return { tone: 'danger', text: 'The demo service is not responding' };
  if (parts.database.status === 'down') return { tone: 'danger', text: 'The database is down' };
  if (parts.cache.status === 'full') return { tone: 'warning', text: 'The cache is full' };
  return { tone: 'ok', text: 'Everything is working' };
}
