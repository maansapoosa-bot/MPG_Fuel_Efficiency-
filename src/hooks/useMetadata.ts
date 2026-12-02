import { useEffect, useState } from 'react';
import { fetchMetadata } from '../api/client';
import type { FullMetadata } from '../types';

const IS_LOCAL = window.location.hostname === 'localhost';

export function useMetadata() {
  const [metadata, setMetadata] = useState<FullMetadata | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [elapsed,  setElapsed]  = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function tryLoad() {
      const maxRetries  = IS_LOCAL ? 2 : 6;
      const retryDelay  = IS_LOCAL ? 1000 : 15000; // 1s locally, 15s on Vercel

      for (let i = 0; i < maxRetries; i++) {
        try {
          const data = await fetchMetadata();
          if (!cancelled) { setMetadata(data); setLoading(false); }
          return;
        } catch {
          if (cancelled) return;
          if (i < maxRetries - 1) await new Promise(r => setTimeout(r, retryDelay));
        }
      }
      if (!cancelled) {
        setError('Cannot connect to backend. Make sure it is running on port 8000.');
        setLoading(false);
      }
    }

    tryLoad();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);

  const progress = IS_LOCAL
    ? Math.min(96, elapsed * 20)           // fills fast locally
    : Math.min(96, (elapsed / 60) * 100);  // slow fill for Render cold start

  return { metadata, loading, error, elapsed, progress };
}
