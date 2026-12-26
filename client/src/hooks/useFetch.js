import { useCallback, useEffect, useState } from 'react';
import { request } from '../api/client.js';

// Loads data from the API when a page opens, and again when the path changes.
// With "refreshEvery" (in milliseconds), it also keeps the data up to date.
// The old data stays on screen until the new data arrives.
export function useFetch(path, { refreshEvery } = {}) {
  const [result, setResult] = useState({ path, data: null, error: null });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    request(path, { signal: controller.signal })
      .then((data) => setResult({ path, data, error: null }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        // A failed refresh keeps the data, but data of another path would be wrong.
        setResult((old) => ({ path, data: old.path === path ? old.data : null, error }));
      });

    // Cancels an old request, so a slow response cannot replace a newer one.
    return () => controller.abort();
  }, [path, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  // Starts counting only after an answer arrives, so a slow server is never asked twice at once.
  useEffect(() => {
    const waitingForFirstAnswer = !result.data && !result.error;
    if (!refreshEvery || waitingForFirstAnswer) return undefined;
    const timer = setTimeout(reload, refreshEvery);
    return () => clearTimeout(timer);
  }, [result, refreshEvery, reload]);

  return { data: result.data, error: result.error, reload };
}
