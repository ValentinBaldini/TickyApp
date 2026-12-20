import type { Ticket } from '../types/ticket';
import type { TimeEntry } from '../types/timeEntry';

export function calculateEntryTotal(
  entry: Pick<TimeEntry, 'hours' | 'hourlyRate'>,
): number {
  return entry.hours * entry.hourlyRate;
}

export function calculateTicketTotals(
  entries: TimeEntry[],
): Map<string, { hours: number; usd: number }> {
  const totals = new Map<string, { hours: number; usd: number }>();
  for (const entry of entries) {
    const current = totals.get(entry.ticketId) ?? { hours: 0, usd: 0 };
    current.hours += entry.hours;
    current.usd += calculateEntryTotal(entry);
    totals.set(entry.ticketId, current);
  }
  return totals;
}

export function calculateMonthlyTotals(
  entries: TimeEntry[],
): Map<number, { hours: number; usd: number }> {
  const totals = new Map<number, { hours: number; usd: number }>();
  for (const entry of entries) {
    const month = Number(entry.date.slice(5, 7));
    const current = totals.get(month) ?? { hours: 0, usd: 0 };
    current.hours += entry.hours;
    current.usd += calculateEntryTotal(entry);
    totals.set(month, current);
  }
  return totals;
}

export function calculateProjectTotals(
  entries: TimeEntry[],
  tickets: Ticket[],
): Map<string, { hours: number; usd: number; ticketCount: number }> {
  const ticketProject = new Map(tickets.map((ticket) => [ticket.id, ticket.projectId]));
  const totals = new Map<string, { hours: number; usd: number; ticketCount: number }>();
  const countedTickets = new Set<string>();
  for (const entry of entries) {
    const projectId = ticketProject.get(entry.ticketId);
    if (!projectId) continue;
    const current = totals.get(projectId) ?? { hours: 0, usd: 0, ticketCount: 0 };
    current.hours += entry.hours;
    current.usd += calculateEntryTotal(entry);
    if (!countedTickets.has(entry.ticketId)) {
      countedTickets.add(entry.ticketId);
      current.ticketCount += 1;
    }
    totals.set(projectId, current);
  }
  return totals;
}

export function calculateProjectMonthTotals(
  entries: readonly TimeEntry[],
  tickets: readonly Ticket[],
  year: number,
  month: number,
): Map<string, { hours: number; usd: number; ticketCount: number }> {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  const monthlyTotals = calculateProjectTotals(
    entries.filter((entry) => entry.date.startsWith(monthPrefix)),
    [...tickets],
  );
  const totals = new Map<string, { hours: number; usd: number; ticketCount: number }>();

  for (const ticket of tickets) {
    const current = totals.get(ticket.projectId) ?? {
      hours: monthlyTotals.get(ticket.projectId)?.hours ?? 0,
      usd: monthlyTotals.get(ticket.projectId)?.usd ?? 0,
      ticketCount: 0,
    };
    current.ticketCount += 1;
    totals.set(ticket.projectId, current);
  }

  return totals;
}
