import { useEffect, useState } from 'react';
import { fetchMetadata } from '../api/client';
import type { FullMetadata } from '../types';

export function useMetadata() {
  const [metadata, setMetadata] = useState<FullMetadata | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [elapsed,  setElapsed]  = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function tryLoad() {
      // Try up to 6 times with 15s between attempts = 90s total
      for (let i = 0; i < 6; i++) {
        try {
          const data = await fetchMetadata();
          if (!cancelled) { setMetadata(data); setLoading(false); }
          return;
        } catch {
          if (cancelled) return;
          if (i < 5) await new Promise(r => setTimeout(r, 15000));
        }
      }
      if (!cancelled) {
        setError('Server unavailable');
        setLoading(false);
      }
    }

    tryLoad();
    return () => { cancelled = true; };
  }, []);

  // Elapsed counter
  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);

  const progress = Math.min(96, (elapsed / 90) * 100);
  return { metadata, loading, error, elapsed, progress };
}
