import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { db } from '../db/database';
import type { TimeEntry } from '../types/timeEntry';

export function useTimeEntries() {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const subscription = liveQuery(() => db.timeEntries.toArray()).subscribe({
      next: (result) => {
        setEntries(
          [...result].sort(
            (a, b) =>
              a.date === b.date
                ? b.createdAt.localeCompare(a.createdAt)
                : b.date.localeCompare(a.date),
          ),
        );
        setError(null);
        setLoading(false);
      },
      error: () => { setError('No se pudieron leer las cargas guardadas.'); setLoading(false); },
    });
    return () => subscription.unsubscribe();
  }, []);

  return { entries, loading, error };
}
