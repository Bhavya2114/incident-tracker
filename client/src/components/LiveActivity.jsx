import { Link } from 'react-router';
import { formatTime } from '../utils/format.js';
import Badge from './Badge.jsx';

// The steps of the current automatic incident, in the order they happened.
export default function LiveActivity({ incident, events, fixing }) {
  if (!incident) {
    return <p className="muted">Nothing has happened yet. Break the service to see each step.</p>;
  }

  return (
    <>
      <p className="badges">
        <Link to={`/incidents/${incident._id}`}>{incident.title}</Link>
        <Badge value={incident.severity} />
        <Badge value={incident.status} />
      </p>
      <ol className="activity" aria-live="polite">
        {events.map((event) => (
          <li key={event._id}>
            <time className="muted" dateTime={event.createdAt}>
              {formatTime(event.createdAt)}
            </time>
            <span>{event.message}</span>
          </li>
        ))}
        {fixing && (
          <li className="activity-current">
            <span className="spinner" aria-hidden="true" />
            <span>Waiting for the service to recover…</span>
          </li>
        )}
      </ol>
    </>
  );
}
