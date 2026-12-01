import { useEffect, useState } from 'react';
import { fetchMetadata } from '../api/client';
import type { FullMetadata } from '../types';

export function useMetadata() {
  const [metadata, setMetadata] = useState<FullMetadata | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);

  useEffect(() => {
    fetchMetadata()
      .then(setMetadata)
      .catch(e => setError(e?.message ?? 'Failed to load metadata'))
      .finally(() => setLoading(false));
  }, []);

  return { metadata, loading, error };
}
