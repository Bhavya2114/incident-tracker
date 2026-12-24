import { useState } from 'react';

// Runs a save, update or delete, and tracks whether it is busy or has failed.
export function useAction(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function run(...args) {
    setBusy(true);
    setError(null);
    try {
      await action(...args);
    } catch (caughtError) {
      setError(caughtError);
    } finally {
      setBusy(false);
    }
  }

  return { run, busy, error };
}
