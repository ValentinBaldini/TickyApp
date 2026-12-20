import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { db } from '../db/database';
import type { MonthlyClosure } from '../types/monthlyClosure';

export function useMonthlyClosures() {
  const [closures, setClosures] = useState<MonthlyClosure[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const subscription = liveQuery(() => db.monthlyClosures.toArray()).subscribe({
      next: (result) => {
        setClosures(result);
        setError(null);
        setLoading(false);
      },
      error: () => { setError('No se pudieron leer los cierres mensuales.'); setLoading(false); },
    });
    return () => subscription.unsubscribe();
  }, []);

  return { closures, loading, error };
}
