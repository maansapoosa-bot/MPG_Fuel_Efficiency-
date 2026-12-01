import { useEffect, useState, useCallback } from 'react';
import { fetchMetadata } from '../api/client';
import type { FullMetadata } from '../types';

const MAX_RETRIES = 4;
const RETRY_DELAY = 8000; // 8s between retries

export function useMetadata() {
  const [metadata, setMetadata] = useState<FullMetadata | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [attempt,  setAttempt]  = useState(1);       // which retry we're on
  const [elapsed,  setElapsed]  = useState(0);        // seconds since start

  const load = useCallback(async (retryCount: number) => {
    try {
      const data = await fetchMetadata();
      setMetadata(data);
      setLoading(false);
    } catch {
      if (retryCount < MAX_RETRIES) {
        setAttempt(retryCount + 1);
        setTimeout(() => load(retryCount + 1), RETRY_DELAY);
      } else {
        setError('Server is unavailable. Please try refreshing in a moment.');
        setLoading(false);
      }
    }
  }, []);

  // Elapsed seconds counter for the progress bar
  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);

  useEffect(() => { load(1); }, [load]);

  // Progress: estimate based on typical ~30s cold start
  const progress = Math.min(95, (elapsed / 35) * 100);

  return { metadata, loading, error, attempt, elapsed, progress };
}
