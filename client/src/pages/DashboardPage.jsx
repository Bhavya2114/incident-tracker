import { CircleCheck, FolderOpen, Search, Timer, Wrench } from 'lucide-react';
import { Link } from 'react-router';
import Badge from '../components/Badge.jsx';
import DailyChart from '../components/DailyChart.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IncidentTable from '../components/IncidentTable.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDuration } from '../utils/format.js';

// The server groups incidents by day, so it needs to know the user's time zone.
const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

const REFRESH_INTERVAL_MS = 5000;

export default function DashboardPage() {
  const { data, error, reload } = useFetch(
    `/dashboard?timeZone=${encodeURIComponent(TIME_ZONE)}`,
    { refreshEvery: REFRESH_INTERVAL_MS },
  );

  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <p>Loading…</p>;

  const { statusCounts, unresolvedBySeverity, averageFixTimeMs, fixedAutomatically } = data;
  const stats = [
    { label: 'Open', value: statusCounts.open, Icon: FolderOpen, tone: 'info' },
    {
      label: 'Investigating',
      value: statusCounts.investigating,
      Icon: Search,
      tone: 'warning',
    },
    { label: 'Resolved', value: statusCounts.resolved, Icon: CircleCheck, tone: 'ok' },
    { label: 'Fixed automatically', value: fixedAutomatically, Icon: Wrench, tone: 'info' },
    {
      label: 'Average time to fix',
      value: averageFixTimeMs === null ? '–' : formatDuration(averageFixTimeMs),
      Icon: Timer,
      tone: 'info',
    },
  ];

  return (
    <>
      <h1>Dashboard</h1>

      <dl className="stats">
        {stats.map(({ label, value, Icon, tone }) => (
          <div key={label} className="card stat">
            <dt>
              <span className={`stat-icon stat-${tone}`}>
                <Icon size={18} aria-hidden="true" />
              </span>
              {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="columns">
        <section className="card">
          <h2>Incidents reported in the last 7 days</h2>
          <DailyChart days={data.reportedPerDay} />
        </section>
        <section className="card">
          <h2>Unresolved by severity</h2>
          <SeverityBars counts={unresolvedBySeverity} />
        </section>
      </div>

      <section>
        <h2>Overdue critical incidents</h2>
        {data.overdueIncidents.length > 0 ? (
          <IncidentTable incidents={data.overdueIncidents} />
        ) : (
          <p className="card muted">
            None. A critical incident is overdue when it is not resolved within an hour.
          </p>
        )}
      </section>

      <section>
        <h2>Latest incidents</h2>
        {data.latestIncidents.length > 0 ? (
          <IncidentTable incidents={data.latestIncidents} />
        ) : (
          <p className="card muted">
            No incidents yet. Report one, or break the demo service on the{' '}
            <Link to="/service-health">Service health</Link> page.
          </p>
        )}
      </section>
    </>
  );
}

function SeverityBars({ counts }) {
  const highest = Math.max(...Object.values(counts), 1);

  return (
    <ul className="severity-bars">
      {['critical', 'medium', 'small'].map((severity) => (
        <li key={severity}>
          <Badge value={severity} />
          <div className="meter">
            <div
              className={`meter-fill fill-${severity}`}
              style={{ width: `${(counts[severity] / highest) * 100}%` }}
            />
          </div>
          <strong>{counts[severity]}</strong>
        </li>
      ))}
    </ul>
  );
}
