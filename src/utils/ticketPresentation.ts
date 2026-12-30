import type { TimeEntry } from '../types/timeEntry';
import { isProjectColor, PROJECT_COLORS } from '../constants/projectColors.ts';
import type { ProjectColor } from '../constants/projectColors.ts';

export function getProjectColor(projectId: string, selectedColor?: string): ProjectColor {
  if (isProjectColor(selectedColor)) return selectedColor;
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
