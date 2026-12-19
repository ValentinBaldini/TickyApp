import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { db } from '../db/database';
import type { Ticket } from '../types/ticket';
import { collator } from '../utils/collator';

export function useTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const subscription = liveQuery(() => db.tickets.toArray()).subscribe({
      next: (result) => {
        setTickets([...result].sort((a, b) => collator.compare(a.code, b.code)));
        setLoading(false);
      },
      error: () => setLoading(false),
    });
    return () => subscription.unsubscribe();
  }, []);

  return { tickets, loading };
}