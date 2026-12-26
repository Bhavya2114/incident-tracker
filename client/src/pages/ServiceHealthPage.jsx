import { breakService, checkNow, repairService } from '../api/demoService.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IncidentProgress from '../components/IncidentProgress.jsx';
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
    result: 'Clearing the cache fails twice, so an engineer gets a message.',
  },
  {
    problem: 'database_down',
    label: 'Disconnect the database',
    result: 'The shop stops working. An engineer gets a message at once.',
  },
];

export default function ServiceHealthPage() {
  // The server checks and fixes the service by itself, so keep this page up to date.
  const { data, error, reload } = useFetch('/demo-service', { refreshEvery: REFRESH_INTERVAL_MS });

  const { run, busy, error: actionError } = useAction(async (action) => {
    await action();
    reload();
  });

  if (error && !data) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <p>Loading…</p>;

  const { parts, fixing, secondsToNextCheck, recentIncidents, currentIncident, currentEvents } = data;
  const checksOn = secondsToNextCheck !== null;

  return (
    <>
      <h1>Service health</h1>
      <ErrorMessage error={actionError ?? error} />

      <StatusBanner parts={parts} fixing={fixing} secondsToNextCheck={secondsToNextCheck}>
        {checksOn && (
          <button type="button" className="button" disabled={busy} onClick={() => run(checkNow)}>
            Check now
          </button>
        )}
        <button type="button" className="button" disabled={busy} onClick={() => run(repairService)}>
          Repair by hand
        </button>
      </StatusBanner>

      {currentIncident && <IncidentProgress incident={currentIncident} events={currentEvents} />}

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
          <LiveActivity incident={currentIncident} events={currentEvents} fixing={fixing} />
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
      <span className="banner-dot" aria-hidden="true" />
      <div role="status">
        <strong>{text}</strong>
      </div>
      <span>
        {secondsToNextCheck === null
          ? 'The online app runs the checks'
          : `Next check in ${secondsToNextCheck} s`}
      </span>
      <div className="banner-actions">{children}</div>
    </div>
  );
}

function describeStatus(parts, fixing) {
  if (fixing) return { tone: 'warning', text: 'Trying to fix the service…' };
  if (!parts) return { tone: 'danger', text: 'The demo service is not responding' };

  const databaseDown = parts.database.status === 'down';
  const cacheFull = parts.cache.status === 'full';
  if (databaseDown && cacheFull) {
    return { tone: 'danger', text: 'The database is down and the cache is full' };
  }
  if (databaseDown) return { tone: 'danger', text: 'The database is down' };
  if (cacheFull) return { tone: 'warning', text: 'The cache is full' };
  return { tone: 'ok', text: 'Everything is working' };
}
