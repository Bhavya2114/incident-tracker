import { Link } from 'react-router';
import { markAsRead } from '../api/messages.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDate } from '../utils/format.js';

const REFRESH_INTERVAL_MS = 5000;

export default function MessagesPage() {
  const { data, error, reload } = useFetch('/messages', { refreshEvery: REFRESH_INTERVAL_MS });

  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (!data) return <p>Loading…</p>;

  return (
    <>
      <h1>Messages to engineers</h1>
      {data.messages.length === 0 && (
        <p className="card muted">
          No messages yet. An engineer gets one when an incident is assigned to them.
        </p>
      )}
      <ul className="messages">
        {data.messages.map((message) => (
          <li key={message._id} className={message.readAt ? 'card' : 'card message-unread'}>
            <div>
              <strong>To {message.engineer}</strong>
              {!message.readAt && <span className="badge badge-open">New</span>}
              <span className="muted">{formatDate(message.createdAt)}</span>
            </div>
            <p>{message.text}</p>
            <Link
              to={`/incidents/${message.incidentId}`}
              className="button"
              // If this fails, the message only stays unread, so the error can be ignored.
              onClick={() => markAsRead(message._id).catch(() => {})}
            >
              Open incident
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
