import { db } from '../db/database';
import { todayISO } from '../utils/dates';
import { createTimerDraftService, type TimerDraftPersistence } from './timerDraft.service';

const persistence: TimerDraftPersistence = {
  transaction: (operation) => db.transaction(
    'rw',
    db.timerSessions,
    db.tickets,
    db.timeEntries,
    db.monthlyClosures,
    async () => operation({
      getSession: (id) => db.timerSessions.get(id),
      getTicket: (id) => db.tickets.get(id),
      listEntries: () => db.timeEntries.toArray(),
      listClosures: () => db.monthlyClosures.toArray(),
      addTimeEntry: async (entry) => { await db.timeEntries.add(entry); },
      putSession: async (session) => { await db.timerSessions.put(session); },
      deleteSession: async (id) => { await db.timerSessions.delete(id); },
    }),
  ),
};

export const timerDraftService = createTimerDraftService(persistence, todayISO);
