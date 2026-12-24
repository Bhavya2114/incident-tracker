import { formatDate } from '../utils/format.js';

export default function Timeline({ events }) {
  return (
    <ol className="timeline">
      {events.map((event) => (
        <li key={event._id} className={`timeline-item timeline-${event.type}`}>
          <p>
            {event.type === 'note' && <strong>Note: </strong>}
            {event.message}
          </p>
          <time className="muted" dateTime={event.createdAt}>
            {formatDate(event.createdAt)}
          </time>
        </li>
      ))}
    </ol>
  );
}
