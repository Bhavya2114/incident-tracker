import { useEffect, useState } from 'react';

// Returns the current time, updated every second while "active" is true.
export function useNow(active) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);

  return now;
}
