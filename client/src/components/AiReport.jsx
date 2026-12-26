import { FileText } from 'lucide-react';
import { writeReport } from '../api/incidents.js';
import { useAction } from '../hooks/useAction.js';
import ErrorMessage from './ErrorMessage.jsx';

// After an incident is resolved, AI can write a short report for the team.
export default function AiReport({ incident, onChange }) {
  const { aiReport: report } = incident;
  const { run, busy, error } = useAction(async () => {
    await writeReport(incident._id);
    onChange();
  });

  return (
    <section className="card">
      <h2>
        <FileText size={18} aria-hidden="true" /> Incident report
      </h2>
      <ErrorMessage error={error} />

      {report ? (
        <dl className="ai-answer">
          <dt>What happened</dt>
          <dd>{report.summary}</dd>
          <dt>Why it happened</dt>
          <dd>{report.cause}</dd>
          <dt>How it was fixed</dt>
          <dd>{report.resolution}</dd>
          <dt>How to prevent it</dt>
          <dd>
            <ul>
              {report.prevention.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </dd>
        </dl>
      ) : (
        <p>AI can write a short report: what broke, why, and how to prevent it next time.</p>
      )}

      <button
        type="button"
        className={report ? 'button' : 'button button-primary'}
        disabled={busy}
        onClick={() => run()}
      >
        {busy && 'AI is writing the report…'}
        {!busy && (report ? 'Write again' : 'Write report with AI')}
      </button>
      {report && <p className="muted">Written by AI. Check it before you share it.</p>}
    </section>
  );
}
