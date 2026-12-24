import { useState } from 'react';
import { useAction } from '../hooks/useAction.js';
import ErrorMessage from './ErrorMessage.jsx';

export default function NoteForm({ onAdd }) {
  const [message, setMessage] = useState('');
  const { run, busy, error } = useAction(async () => {
    await onAdd(message);
    setMessage('');
  });

  function handleSubmit(event) {
    event.preventDefault();
    run();
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <ErrorMessage error={error} />
      <div>
        <label htmlFor="note">Add a note</label>
        <textarea
          id="note"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          required
          maxLength={500}
          rows={3}
        />
      </div>
      <button type="submit" className="button" disabled={busy || !message.trim()}>
        {busy ? 'Adding…' : 'Add note'}
      </button>
    </form>
  );
}
