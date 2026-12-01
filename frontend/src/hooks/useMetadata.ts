import { useEffect, useState } from 'react';
import { fetchMetadata } from '../api/client';
import type { FullMetadata } from '../types';

export function useMetadata() {
  const [metadata, setMetadata] = useState<FullMetadata | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [elapsed,  setElapsed]  = useState(0);

  // Single fetch with 90s timeout — enough for any cold start
  useEffect(() => {
    let cancelled = false;

    fetchMetadata()
      .then(data => { if (!cancelled) { setMetadata(data); setLoading(false); } })
      .catch(() => {
        if (cancelled) return;
        // One retry after 5s
        setTimeout(() => {
          fetchMetadata()
            .then(data => { if (!cancelled) { setMetadata(data); setLoading(false); } })
            .catch(e => { if (!cancelled) { setError(e?.message ?? 'Server unavailable'); setLoading(false); } });
        }, 5000);
      });

    return () => { cancelled = true; };
  }, []);

  // Elapsed seconds for progress bar
  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);

  // Smooth progress over 60s
  const progress = Math.min(96, (elapsed / 60) * 100);

  return { metadata, loading, error, elapsed, progress };
}
