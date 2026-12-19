import type { TimerSession } from '../types/timerSession';

/** Calculates elapsed time from persisted timestamps, including paused segments. */
export function calculateTimerDurationMs(
  session: Pick<TimerSession, 'status' | 'currentSegmentStartedAt' | 'accumulatedMs'>,
  now: string | number = Date.now(),
): number {
  if (!Number.isSafeInteger(session.accumulatedMs) || session.accumulatedMs < 0) {
    throw new RangeError('La duración acumulada del timer no es válida.');
  }

  if (session.status !== 'running') return session.accumulatedMs;
  if (!session.currentSegmentStartedAt) {
    throw new Error('El timer en marcha no tiene inicio de segmento.');
  }

  const segmentStart = Date.parse(session.currentSegmentStartedAt);
  const nowMs = typeof now === 'number' ? now : Date.parse(now);
  if (!Number.isFinite(segmentStart) || !Number.isFinite(nowMs)) {
    throw new RangeError('La fecha del segmento del timer no es válida.');
  }
  if (nowMs < segmentStart) {
    throw new RangeError('La hora actual es anterior al inicio del segmento.');
  }

  const durationMs = session.accumulatedMs + nowMs - segmentStart;
  if (!Number.isSafeInteger(durationMs)) {
    throw new RangeError('La duración del timer excede el rango permitido.');
  }
  return durationMs;
}
