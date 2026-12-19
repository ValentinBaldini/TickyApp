import { liveQuery } from 'dexie';
import { useCallback, useEffect, useState } from 'react';
import { db } from '../db/database';
import { timerService } from '../services/timer.dexie';
import type { TimerSession } from '../types/timerSession';
import { calculateTimerDurationMs } from '../utils/timerDuration';

export type GlobalTimerState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'empty' }
  | {
      status: 'active';
      session: TimerSession;
      ticketCode: string;
      ticketTitle: string;
      projectName: string;
      unavailable: boolean;
      durationMs: number;
    };

function readGlobalTimer() {
  return db.transaction('r', db.timerSessions, db.tickets, db.projects, async () => {
    const sessions = await db.timerSessions.toArray();
    const activeSessions = sessions.filter(
      (session) => session.status === 'running' || session.status === 'paused',
    );
    if (activeSessions.length > 1) {
      throw new Error('Se encontraron varias sesiones activas.');
    }
    const session = activeSessions[0];
    if (!session) return null;

    const [ticket, project] = await Promise.all([
      db.tickets.get(session.ticketId),
      db.projects.get(session.projectId),
    ]);
    return {
      session,
      ticketCode: ticket?.code ?? 'Ticket no disponible',
      ticketTitle: ticket?.title ?? '',
      projectName: project?.name ?? 'Proyecto no disponible',
      unavailable: !ticket || !ticket.active || !project || !project.active,
    };
  });
}

export function useGlobalTimer() {
  const [data, setData] = useState<Awaited<ReturnType<typeof readGlobalTimer>> | undefined>();
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const subscription = liveQuery(readGlobalTimer).subscribe({
      next: (result) => {
        setData(result);
        setLoadError(false);
        setNow(Date.now());
      },
      error: () => setLoadError(true),
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const interval = window.setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const transition = useCallback(async (action: 'pause' | 'resume' | 'stopToDraft') => {
    setBusy(true);
    setActionError(null);
    try {
      await timerService[action]();
      setNow(Date.now());
    } catch {
      setActionError('No se pudo guardar el cambio del timer. Revisá el almacenamiento e intentá de nuevo.');
    } finally {
      setBusy(false);
    }
  }, []);

  let state: GlobalTimerState;
  if (loadError) {
    state = { status: 'error', message: 'No se pudo leer el timer guardado.' };
  } else if (data === undefined) {
    state = { status: 'loading' };
  } else if (data === null) {
    state = { status: 'empty' };
  } else {
    try {
      state = {
        ...data,
        status: 'active',
        durationMs: calculateTimerDurationMs(data.session, now),
      };
    } catch {
      state = { status: 'error', message: 'No se pudo calcular el tiempo del timer guardado.' };
    }
  }

  return { state, busy, actionError, transition };
}
