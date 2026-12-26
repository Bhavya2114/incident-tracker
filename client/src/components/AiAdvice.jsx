import { Sparkles } from 'lucide-react';
import { askForAdvice } from '../api/incidents.js';
import { useAction } from '../hooks/useAction.js';
import ErrorMessage from './ErrorMessage.jsx';

// For incidents that a person reported. AI only gives advice here, and the person does the steps.
export default function AiAdvice({ incident, onChange }) {
  const { aiAdvice: advice, status } = incident;
  const { run, busy, error } = useAction(async () => {
    await askForAdvice(incident._id);
    onChange();
  });

  const resolved = status === 'resolved';
  if (resolved && !advice) return null;

  return (
    <section className="card">
      <h2>
        <Sparkles size={18} aria-hidden="true" /> AI help
      </h2>
      <ErrorMessage error={error} />

      {advice ? (
        <dl className="ai-answer">
          <dt>Likely cause</dt>
          <dd>{advice.cause}</dd>
          <dt>Steps to try</dt>
          <dd>
            <ol>
              {advice.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </dd>
        </dl>
      ) : (
        <p>AI can read this incident, suggest a likely cause and list steps to try.</p>
      )}

      {!resolved && (
        <>
          <button
            type="button"
            className={advice ? 'button' : 'button button-primary'}
            disabled={busy}
            onClick={() => run()}
          >
            {busy && 'AI is reading the incident…'}
            {!busy && (advice ? 'Ask again' : 'Ask AI')}
          </button>
          <p className="muted">
            AI knows only what is written here and cannot see the service. Add what you find as a
            note, then ask again for better advice.
          </p>
        </>
      )}
    </section>
  );
}
