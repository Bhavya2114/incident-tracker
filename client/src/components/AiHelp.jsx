import { Sparkles } from 'lucide-react';
import { approveSuggestion, askAi } from '../api/incidents.js';
import { useAction } from '../hooks/useAction.js';
import { capitalize } from '../utils/format.js';
import ErrorMessage from './ErrorMessage.jsx';

const RESULT_TEXT = {
  running: 'The fix is running…',
  worked: 'The fix worked.',
  failed: 'This fix did not work or was interrupted. Ask again to get another idea.',
};

// Lets the engineer ask AI for a fix. Nothing runs until the engineer approves it.
export default function AiHelp({ incident, onChange }) {
  const { aiSuggestion: suggestion, status } = incident;

  const askAction = useAction(async () => {
    await askAi(incident._id);
    onChange();
  });
  const approveAction = useAction(async () => {
    try {
      await approveSuggestion(incident._id);
    } finally {
      onChange();
    }
  });

  const busy = askAction.busy || approveAction.busy;
  const resolved = status === 'resolved';
  if (resolved && !suggestion) return null;

  return (
    <section className="card">
      <h2>
        <Sparkles size={18} aria-hidden="true" /> AI help
      </h2>
      <ErrorMessage error={askAction.error ?? approveAction.error} />

      {suggestion ? (
        <Suggestion suggestion={suggestion} />
      ) : (
        <p>AI can read this incident, explain the likely cause and suggest a fix.</p>
      )}

      {!resolved && (
        <div className="actions">
          {suggestion?.status === 'pending' && suggestion.fix && (
            <button
              type="button"
              className="button button-primary"
              disabled={busy}
              onClick={() => approveAction.run()}
            >
              {approveAction.busy ? 'Running the fix…' : 'Approve and run the fix'}
            </button>
          )}
          <button
            type="button"
            className={suggestion ? 'button' : 'button button-primary'}
            disabled={busy || suggestion?.status === 'running'}
            onClick={() => askAction.run()}
          >
            {askAction.busy && 'AI is reading the incident…'}
            {!askAction.busy && (suggestion ? 'Ask again' : 'Ask AI')}
          </button>
        </div>
      )}
      {!resolved && (
        <p className="muted">Nothing runs until you approve it. AI can be wrong, so check it first.</p>
      )}
    </section>
  );
}

function Suggestion({ suggestion }) {
  const { cause, explanation, fixLabel, status } = suggestion;
  return (
    <>
      <dl className="ai-answer">
        <dt>Likely cause</dt>
        <dd>{cause}</dd>
        <dt>Suggested fix</dt>
        <dd>
          <strong>{fixLabel ? capitalize(fixLabel) : 'No suitable fix found'}</strong>
        </dd>
        <dt>Why</dt>
        <dd>{explanation}</dd>
      </dl>
      {RESULT_TEXT[status] && <p role="status">{RESULT_TEXT[status]}</p>}
    </>
  );
}
