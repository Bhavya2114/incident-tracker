import { useCallback, useEffect, useState } from 'react';
import { request } from '../api/client.js';

// Loads data from the API when a page opens, and again when the path changes.
// With "refreshEvery" (in milliseconds), it also keeps the data up to date.
// The old data stays on screen until the new data arrives.
export function useFetch(path, { refreshEvery } = {}) {
  const [result, setResult] = useState({ data: null, error: null });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    request(path, { signal: controller.signal })
      .then((data) => setResult({ data, error: null }))
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ data: null, error });
      });

    // Cancels an old request, so a slow response cannot replace a newer one.
    return () => controller.abort();
  }, [path, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  useEffect(() => {
    if (!refreshEvery) return undefined;
    const timer = setInterval(reload, refreshEvery);
    return () => clearInterval(timer);
  }, [refreshEvery, reload]);

  return { ...result, reload };
}
