import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { db } from '../db/database';
import type { MonthlyClosure } from '../types/monthlyClosure';

export function useMonthlyClosures() {
  const [closures, setClosures] = useState<MonthlyClosure[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const subscription = liveQuery(() => db.monthlyClosures.toArray()).subscribe({
      next: (result) => {
        setClosures(result);
        setLoading(false);
      },
      error: () => setLoading(false),
    });
    return () => subscription.unsubscribe();
  }, []);

  return { closures, loading };
}
