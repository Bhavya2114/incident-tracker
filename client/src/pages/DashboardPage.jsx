import { Link } from 'react-router';
import Badge from '../components/Badge.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IncidentTable from '../components/IncidentTable.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDuration } from '../utils/format.js';

export default function DashboardPage() {
  const { data, error, reload } = useFetch('/dashboard');

  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <p>Loading…</p>;

  const { statusCounts, unresolvedBySeverity, averageFixTimeMs, overdueIncidents } = data;
  const stats = [
    { label: 'Open', value: statusCounts.open },
    { label: 'Investigating', value: statusCounts.investigating },
    { label: 'Resolved', value: statusCounts.resolved },
    {
      label: 'Average time to fix',
      value: averageFixTimeMs === null ? '–' : formatDuration(averageFixTimeMs),
    },
  ];

  return (
    <>
      <h1>Dashboard</h1>

      <dl className="stats">
        {stats.map(({ label, value }) => (
          <div key={label} className="card stat">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <section className="card">
        <h2>Unresolved by severity</h2>
        <ul className="severity-list">
          {['critical', 'medium', 'small'].map((severity) => (
            <li key={severity}>
              <Badge value={severity} /> <strong>{unresolvedBySeverity[severity]}</strong>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Overdue critical incidents</h2>
        {overdueIncidents.length > 0 ? (
          <IncidentTable incidents={overdueIncidents} />
        ) : (
          <p className="muted">
            None. A critical incident is overdue when it is not resolved within an hour.
          </p>
        )}
      </section>

      <Link to="/incidents">See all incidents</Link>
    </>
  );
}
