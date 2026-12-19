// Aviso preventivo y no invasivo: 8 horas. Nunca pausa ni detiene el timer.
export const LONG_TIMER_WARNING_MS = 8 * 60 * 60 * 1000;

export type TimerShortcutTarget = {
  tagName?: string;
  isContentEditable?: boolean;
};

export function shouldHandleTimerShortcut(input: {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  repeat?: boolean;
  dialogOpen?: boolean;
  target?: TimerShortcutTarget | null;
}): boolean {
  if (
    input.key.toLowerCase() !== 't' || input.ctrlKey || input.altKey ||
    input.metaKey || input.shiftKey || input.repeat || input.dialogOpen
  ) return false;
  const tagName = input.target?.tagName?.toLowerCase();
  if (input.target?.isContentEditable) return false;
  return !tagName || !['input', 'textarea', 'select'].includes(tagName);
}

export function getTimerStartBehavior(
  active: { ticketId: string; projectId: string } | null,
  requested: { ticketId: string; projectId: string },
): 'start' | 'confirm-switch' | 'already-running' {
  if (!active) return 'start';
  return active.ticketId === requested.ticketId && active.projectId === requested.projectId
    ? 'already-running'
    : 'confirm-switch';
}

export function formatTimerDocumentTitle(durationMs: number): string {
  const totalMinutes = Math.floor(durationMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `▶ ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} · Ticky`;
}
