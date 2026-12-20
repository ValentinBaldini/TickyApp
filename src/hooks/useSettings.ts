import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { db, SETTINGS_ID } from '../db/database';

export function useDefaultHourlyRate() {
  const [rate, setRate] = useState(0);
  const [dailyTargetHours, setDailyTargetHours] = useState(8);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const subscription = liveQuery(() => db.settings.get(SETTINGS_ID)).subscribe({
      next: (result) => {
        setRate(result?.defaultHourlyRate ?? 0);
        setDailyTargetHours(result?.dailyTargetHours ?? 8);
        setError(null);
        setLoading(false);
      },
      error: () => { setError('No se pudieron leer las preferencias guardadas.'); setLoading(false); },
    });
    return () => subscription.unsubscribe();
  }, []);

  return { rate, dailyTargetHours, loading, error };
}
