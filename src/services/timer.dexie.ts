import { db, SETTINGS_ID } from '../db/database';
import { createTimerService, type TimerPersistence } from './timer.service';

const persistence: TimerPersistence = {
  readSessions: () => db.timerSessions.toArray(),
  transaction: (operation) => db.transaction(
    'rw',
    db.timerSessions,
    db.tickets,
    db.projects,
    db.settings,
    async () => operation({
      listSessions: () => db.timerSessions.toArray(),
      getSession: (id) => db.timerSessions.get(id),
      addSession: async (session) => { await db.timerSessions.add(session); },
      putSession: async (session) => { await db.timerSessions.put(session); },
      deleteSession: async (id) => { await db.timerSessions.delete(id); },
      getTicketProjectId: async (ticketId) => (await db.tickets.get(ticketId))?.projectId,
      projectExists: async (projectId) => (await db.projects.get(projectId)) !== undefined,
      getDefaultHourlyRate: async () =>
        (await db.settings.get(SETTINGS_ID))?.defaultHourlyRate,
    }),
  ),
};

export const timerService = createTimerService(persistence);
