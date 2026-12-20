import type { TimeEntry } from '../types/timeEntry';

const PROJECT_COLORS = [
  '#FF6B35',
  '#F4B942',
  '#86B89A',
  '#5BA89B',
  '#74A9CF',
  '#687FBD',
  '#9A83C5',
  '#B079A0',
  '#D88692',
  '#C97A55',
] as const;

export function getProjectColor(projectId: string): string {
  let hash = 2166136261;
  for (let index = 0; index < projectId.length; index += 1) {
    hash ^= projectId.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return PROJECT_COLORS[(hash >>> 0) % PROJECT_COLORS.length];
}

export function getTicketHours(entries: readonly TimeEntry[]): Map<string, number> {
  const hoursByTicket = new Map<string, number>();
  for (const entry of entries) {
    hoursByTicket.set(entry.ticketId, (hoursByTicket.get(entry.ticketId) ?? 0) + entry.hours);
  }
  return hoursByTicket;
}
