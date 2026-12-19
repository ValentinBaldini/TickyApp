import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { db, SETTINGS_ID } from '../db/database';

export function useDefaultHourlyRate() {
  const [rate, setRate] = useState(0);
  const [dailyTargetHours, setDailyTargetHours] = useState(8);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const subscription = liveQuery(() => db.settings.get(SETTINGS_ID)).subscribe({
      next: (result) => {
        setRate(result?.defaultHourlyRate ?? 0);
        setDailyTargetHours(result?.dailyTargetHours ?? 8);
        setLoading(false);
      },
      error: () => setLoading(false),
    });
    return () => subscription.unsubscribe();
  }, []);

  return { rate, dailyTargetHours, loading };
}
