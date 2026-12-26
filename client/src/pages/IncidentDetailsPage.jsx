import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { addNote, changeStatus, deleteIncident, updateIncident } from '../api/incidents.js';
import AiAdvice from '../components/AiAdvice.jsx';
import AiHelp from '../components/AiHelp.jsx';
import AiReport from '../components/AiReport.jsx';
import Badge from '../components/Badge.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IncidentForm from '../components/IncidentForm.jsx';
import IncidentProgress from '../components/IncidentProgress.jsx';
import NoteForm from '../components/NoteForm.jsx';
import Timeline from '../components/Timeline.jsx';
import { useAction } from '../hooks/useAction.js';
import { useFetch } from '../hooks/useFetch.js';
import { formatDate, formatDuration } from '../utils/format.js';

// The button to show for each status. The server checks the rule again.
const NEXT_STEP = {
  open: { status: 'investigating', label: 'Start investigating' },
  investigating: { status: 'resolved', label: 'Mark as resolved' },
};

const REFRESH_INTERVAL_MS = 2000;

export default function IncidentDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const { data, error, reload } = useFetch(`/incidents/${id}`, {
    // The app and other people can change the incident, so show each step as it happens.
    refreshEvery: editing ? undefined : REFRESH_INTERVAL_MS,
  });

  const statusAction = useAction(async (status) => {
    try {
      await changeStatus(id, status);
    } finally {
      // Also reload after a failure, because someone else may have changed the status.
      reload();
    }
  });

  const deleteAction = useAction(async () => {
    await deleteIncident(id);
    navigate('/incidents');
  });

  async function handleSave(values) {
    await updateIncident(id, values);
    setEditing(false);
    reload();
  }

  async function handleAddNote(message) {
    await addNote(id, message);
    reload();
  }

  function handleDelete() {
    if (window.confirm('Delete this incident and its timeline? This cannot be undone.')) {
      deleteAction.run();
    }
  }

  // A failed refresh must not remove a half-written note, so keep showing the page if possible.
  if (error && !data) {
    return (
      <>
        <ErrorMessage error={error} onRetry={reload} />
        <Link to="/incidents">Back to incidents</Link>
      </>
    );
  }
  if (!data) return <p>Loading…</p>;

  const { incident, events } = data;

  if (editing) {
    return (
      <>
        <h1>Edit incident</h1>
        <IncidentForm
          incident={incident}
          submitLabel="Save changes"
          onSubmit={handleSave}
          onCancel={() => setEditing(false)}
        />
      </>
    );
  }

  const nextStep = NEXT_STEP[incident.status];
  const busy = statusAction.busy || deleteAction.busy;

  return (
    <>
      <Link to="/incidents">Back to incidents</Link>
      <h1>{incident.title}</h1>
      <p className="badges">
        <Badge value={incident.severity} />
        <Badge value={incident.status} />
        {incident.isOverdue && <strong className="overdue">Overdue</strong>}
      </p>

      <ErrorMessage error={statusAction.error ?? deleteAction.error ?? error} />

      <div className="actions">
        {nextStep && (
          <button
            type="button"
            className="button button-primary"
            disabled={busy}
            onClick={() => statusAction.run(nextStep.status)}
          >
            {nextStep.label}
          </button>
        )}
        <button type="button" className="button" disabled={busy} onClick={() => setEditing(true)}>
          Edit
        </button>
        <button type="button" className="button button-danger" disabled={busy} onClick={handleDelete}>
          Delete
        </button>
      </div>

      {incident.source === 'auto' && <IncidentProgress incident={incident} events={events} />}

      <div className="details">
        <div>
          {incident.source === 'auto' ? (
            <AiHelp incident={incident} onChange={reload} />
          ) : (
            <AiAdvice incident={incident} onChange={reload} />
          )}
          {incident.status === 'resolved' && <AiReport incident={incident} onChange={reload} />}
          <section className="card">
            <h2>Details</h2>
            <p className="description">{incident.description}</p>
            <IncidentFacts incident={incident} />
          </section>
        </div>

        <section className="card">
          <h2>Timeline</h2>
          <Timeline events={events} />
          <NoteForm onAdd={handleAddNote} />
        </section>
      </div>
    </>
  );
}

function IncidentFacts({ incident }) {
  const { service, assignee, source, createdAt, resolvedAt } = incident;
  const facts = [
    ['Service', service],
    ['Assignee', assignee || 'Nobody'],
    ['Reported by', source === 'auto' ? 'Health check' : 'A person'],
    ['Created', formatDate(createdAt)],
  ];
  if (resolvedAt) {
    facts.push(['Resolved', formatDate(resolvedAt)]);
    facts.push(['Time to fix', formatDuration(new Date(resolvedAt) - new Date(createdAt))]);
  }

  return (
    <dl className="facts">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
