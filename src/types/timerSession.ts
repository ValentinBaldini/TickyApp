export type TimerSessionStatus = 'running' | 'paused' | 'stopped-draft';

export type TimerSession = {
  id: string;
  ticketId: string;
  projectId: string;
  hourlyRate: number;
  status: TimerSessionStatus;
  startedAt: string;
  currentSegmentStartedAt: string | null;
  accumulatedMs: number;
  stoppedAt: string | null;
  stoppedDate: string | null;
  description?: string;
};
