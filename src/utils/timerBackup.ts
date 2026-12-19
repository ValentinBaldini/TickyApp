import type { TimerSession } from '../types/timerSession';
import { calculateTimerDurationMs } from './timerDuration.ts';

/** Freezes running timers at the backup timestamp so they never resume on restore. */
export function freezeRunningTimersForBackup(
  sessions: TimerSession[],
  exportedAt: string,
): TimerSession[] {
  return sessions.map((session) => {
    if (session.status !== 'running') return { ...session };
    return {
      ...session,
      status: 'paused',
      currentSegmentStartedAt: null,
      accumulatedMs: calculateTimerDurationMs(session, exportedAt),
    };
  });
}
