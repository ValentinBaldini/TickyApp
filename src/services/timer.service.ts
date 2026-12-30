import type { TimerSession } from '../types/timerSession';
import { calculateTimerDurationMs } from '../utils/timerDuration.ts';
import { generateId } from '../utils/id.ts';
import { localDateISO } from '../utils/dates.ts';

export type StartTimerInput = {
  ticketId: string;
  projectId: string;
};

export type TimerTransaction = {
  listSessions(): Promise<TimerSession[]>;
  getSession(id: string): Promise<TimerSession | undefined>;
  addSession(session: TimerSession): Promise<void>;
  putSession(session: TimerSession): Promise<void>;
  deleteSession(id: string): Promise<void>;
  getTicketProjectId(ticketId: string): Promise<string | undefined>;
  projectExists(projectId: string): Promise<boolean>;
  getDefaultHourlyRate(): Promise<number | undefined>;
};

export type TimerPersistence = {
  readSessions(): Promise<TimerSession[]>;
  transaction<T>(operation: (transaction: TimerTransaction) => Promise<T>): Promise<T>;
};

export class TimerTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TimerTransitionError';
  }
}

function isActive(session: TimerSession): boolean {
  return session.status === 'running' || session.status === 'paused';
}

function getOnlyActive(sessions: TimerSession[]): TimerSession | undefined {
  const active = sessions.filter(isActive);
  if (active.length > 1) {
    throw new TimerTransitionError('Se encontraron varias sesiones activas; no se modificó ninguna.');
  }
  return active[0];
}

async function pauseRunningSession(
  transaction: TimerTransaction,
  now: () => string,
): Promise<TimerSession | null> {
  const session = getOnlyActive(await transaction.listSessions());
  if (!session || session.status !== 'running') return null;

  const accumulatedMs = calculateTimerDurationMs(session, now());
  const paused: TimerSession = {
    ...session,
    status: 'paused',
    currentSegmentStartedAt: null,
    accumulatedMs,
  };
  await transaction.putSession(paused);
  return paused;
}

export function createTimerService(
  persistence: TimerPersistence,
  now: () => string = () => new Date().toISOString(),
) {
  return {
    async start(input: StartTimerInput): Promise<TimerSession> {
      return persistence.transaction(async (transaction) => {
        if (getOnlyActive(await transaction.listSessions())) {
          throw new TimerTransitionError('Ya hay un timer en marcha o pausado. Detenelo antes de iniciar otro.');
        }

        const [ticketProjectId, projectExists] = await Promise.all([
          transaction.getTicketProjectId(input.ticketId),
          transaction.projectExists(input.projectId),
        ]);
        if (!ticketProjectId) {
          throw new TimerTransitionError('No se encontró el ticket del timer.');
        }
        if (!projectExists || ticketProjectId !== input.projectId) {
          throw new TimerTransitionError('El ticket no pertenece al proyecto indicado.');
        }

        const startedAt = now();
        const hourlyRate = await transaction.getDefaultHourlyRate();
        if (hourlyRate === undefined) {
          throw new TimerTransitionError('Configurá una tarifa por hora antes de iniciar el timer.');
        }
        if (!Number.isFinite(hourlyRate) || hourlyRate < 0) {
          throw new TimerTransitionError('La tarifa por hora configurada no es válida.');
        }
        const session: TimerSession = {
          id: generateId(),
          ticketId: input.ticketId,
          projectId: input.projectId,
          hourlyRate,
          status: 'running',
          startedAt,
          currentSegmentStartedAt: startedAt,
          accumulatedMs: 0,
          stoppedAt: null,
          stoppedDate: null,
        };
        await transaction.addSession(session);
        return session;
      });
    },

    async pause(): Promise<TimerSession> {
      return persistence.transaction(async (transaction) => {
        const paused = await pauseRunningSession(transaction, now);
        if (!paused) {
          throw new TimerTransitionError('Solo se puede pausar un timer en marcha.');
        }
        return paused;
      });
    },

    async pauseIfRunning(): Promise<TimerSession | null> {
      return persistence.transaction((transaction) => pauseRunningSession(transaction, now));
    },

    async resume(): Promise<TimerSession> {
      return persistence.transaction(async (transaction) => {
        const session = getOnlyActive(await transaction.listSessions());
        if (!session || session.status !== 'paused') {
          throw new TimerTransitionError('Solo se puede reanudar un timer pausado.');
        }
        const resumed: TimerSession = {
          ...session,
          status: 'running',
          currentSegmentStartedAt: now(),
        };
        await transaction.putSession(resumed);
        return resumed;
      });
    },

    async stopToDraft(): Promise<TimerSession> {
      return persistence.transaction(async (transaction) => {
        const session = getOnlyActive(await transaction.listSessions());
        if (!session) throw new TimerTransitionError('No hay un timer activo para detener.');
        const stoppedAt = now();
        const accumulatedMs = calculateTimerDurationMs(session, stoppedAt);
        const draft: TimerSession = {
          ...session,
          status: 'stopped-draft',
          currentSegmentStartedAt: null,
          accumulatedMs,
          stoppedAt,
          stoppedDate: localDateISO(new Date(stoppedAt)),
        };
        await transaction.putSession(draft);
        return draft;
      });
    },

    async discardDraft(id: string): Promise<void> {
      await persistence.transaction(async (transaction) => {
        const session = await transaction.getSession(id);
        if (!session) throw new TimerTransitionError('No se encontró el borrador del timer.');
        if (session.status !== 'stopped-draft') {
          throw new TimerTransitionError('Solo se puede descartar un timer detenido como borrador.');
        }
        await transaction.deleteSession(id);
      });
    },

    async recoverState(): Promise<{ active: TimerSession | null; drafts: TimerSession[] }> {
      const sessions = await persistence.readSessions();
      const active = getOnlyActive(sessions) ?? null;
      return {
        active,
        drafts: sessions.filter((session) => session.status === 'stopped-draft'),
      };
    },

    calculateDuration(session: TimerSession, at: string | number = now()): number {
      return calculateTimerDurationMs(session, at);
    },
  };
}
