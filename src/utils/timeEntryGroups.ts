import type { TimeEntry } from '../types/timeEntry';

export type TimeEntryDateGroup = {
  date: string;
  entries: TimeEntry[];
  hours: number;
};

export function groupTimeEntriesByDate(entries: TimeEntry[]): TimeEntryDateGroup[] {
  const groups = new Map<string, TimeEntryDateGroup>();
  for (const entry of entries) {
    const group = groups.get(entry.date);
    if (group) {
      group.entries.push(entry);
      group.hours += entry.hours;
    } else {
      groups.set(entry.date, { date: entry.date, entries: [entry], hours: entry.hours });
    }
  }
  return [...groups.values()];
}
