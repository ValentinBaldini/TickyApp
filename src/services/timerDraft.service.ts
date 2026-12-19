import type { MonthlyClosure } from '../types/monthlyClosure';
import type { Ticket } from '../types/ticket';
import type { TimeEntry } from '../types/timeEntry';
import type { TimerSession } from '../types/timerSession';
import { getAccountingDate, isDateInClosedMonth } from '../utils/monthlyClosures.ts';
import { generateId } from '../utils/id.ts';

export type TimerDraftTransaction = {
  getSession(id: string): Promise<TimerSession | undefined>;
  getTicket(id: string): Promise<Ticket | undefined>;
  listEntries(): Promise<TimeEntry[]>;
  listClosures(): Promise<MonthlyClosure[]>;
  addTimeEntry(entry: TimeEntry): Promise<void>;
  putSession(session: TimerSession): Promise<void>;
  deleteSession(id: string): Promise<void>;
};

export type TimerDraftPersistence = {
  transaction<T>(operation: (transaction: TimerDraftTransaction) => Promise<T>): Promise<T>;
};

export class TimerDraftError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TimerDraftError';
  }
}

export function createTimerDraftService(
  persistence: TimerDraftPersistence,
  today: () => string,
  now: () => string = () => new Date().toISOString(),
) {
  return {
    async updateDescription(id: string, description: string): Promise<void> {
      await persistence.transaction(async (transaction) => {
        const session = await transaction.getSession(id);
        if (!session || session.status !== 'stopped-draft') {
          throw new TimerDraftError('No se encontró el borrador del timer.');
        }
        const normalized = description.trim();
        if (normalized.length > 500) throw new TimerDraftError('La descripción admite hasta 500 caracteres.');
        await transaction.putSession({ ...session, description: normalized || undefined });
      });
    },

    async saveAsTimeEntry(id: string): Promise<TimeEntry> {
      return persistence.transaction(async (transaction) => {
        const session = await transaction.getSession(id);
        if (!session || session.status !== 'stopped-draft') {
          throw new TimerDraftError('No se encontró el borrador del timer. Puede que ya se haya guardado o descartado.');
        }
        if (!Number.isSafeInteger(session.accumulatedMs) || session.accumulatedMs <= 0) {
          throw new TimerDraftError('El timer debe acumular al menos 1 milisegundo para crear una carga.');
        }
        if (!Number.isFinite(session.hourlyRate) || session.hourlyRate < 0) {
          throw new TimerDraftError('La tarifa guardada en el timer no es válida.');
        }
        const ticket = await transaction.getTicket(session.ticketId);
        if (!ticket || ticket.projectId !== session.projectId) {
          throw new TimerDraftError('El ticket original ya no está disponible. El borrador se conservó.');
        }
        if (!session.stoppedDate) throw new TimerDraftError('El borrador no tiene fecha contable. Se conservó para recuperarlo.');

        const [entries, closures] = await Promise.all([transaction.listEntries(), transaction.listClosures()]);
        const date = getAccountingDate(session.stoppedDate, today(), entries, closures);
        if (isDateInClosedMonth(date, closures)) {
          throw new TimerDraftError('El mes contable está cerrado. Reabrilo desde el Dashboard y reintentá; el borrador sigue guardado.');
        }

        const entry: TimeEntry = {
          id: generateId(),
          ticketId: session.ticketId,
          date,
          hours: session.accumulatedMs / 3_600_000,
          hourlyRate: session.hourlyRate,
          description: session.description?.trim() || undefined,
          createdAt: now(),
        };
        await transaction.addTimeEntry(entry);
        await transaction.deleteSession(id);
        return entry;
      });
    },
  };
}
