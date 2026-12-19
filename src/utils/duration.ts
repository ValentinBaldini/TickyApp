const DURATION_PATTERN = /^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?$/i;

export function parseDurationToHours(value: string): number | null {
  const match = DURATION_PATTERN.exec(value.trim());
  if (!match || (match[1] === undefined && match[2] === undefined)) return null;

  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const totalMinutes = hours * 60 + minutes;

  if (!Number.isSafeInteger(totalMinutes)) return null;
  return totalMinutes / 60;
}

export function formatDuration(hours: number): string {
  if (!Number.isFinite(hours)) return '0m';

  const sign = hours < 0 ? '-' : '';
  const totalMinutes = Math.round(Math.abs(hours) * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (wholeHours === 0) return `${sign}${minutes}m`;
  if (minutes === 0) return `${sign}${wholeHours}h`;
  return `${sign}${wholeHours}h ${minutes}m`;
}
