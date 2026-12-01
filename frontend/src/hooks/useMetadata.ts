import { useEffect, useState } from 'react';
import { fetchMetadata } from '../api/client';
import type { FullMetadata } from '../types';

export function useMetadata() {
  const [metadata, setMetadata] = useState<FullMetadata | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [slow,     setSlow]     = useState(false);

  useEffect(() => {
    // Show "waking up" message after 4s (Render free tier cold start)
    const slowTimer = setTimeout(() => setSlow(true), 4000);

    fetchMetadata()
      .then(setMetadata)
      .catch(e => setError(e?.message ?? 'Failed to load metadata'))
      .finally(() => { setLoading(false); clearTimeout(slowTimer); });

    return () => clearTimeout(slowTimer);
  }, []);

  return { metadata, loading, error, slow };
}
