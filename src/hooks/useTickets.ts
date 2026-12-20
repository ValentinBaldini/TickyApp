import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { db } from '../db/database';
import type { Ticket } from '../types/ticket';
import { collator } from '../utils/collator';

export function useTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const subscription = liveQuery(() => db.tickets.toArray()).subscribe({
      next: (result) => {
        setTickets([...result].sort((a, b) => collator.compare(a.code, b.code)));
        setError(null);
        setLoading(false);
      },
      error: () => { setError('No se pudieron leer los tickets guardados.'); setLoading(false); },
    });
    return () => subscription.unsubscribe();
  }, []);

  return { tickets, loading, error };
}
