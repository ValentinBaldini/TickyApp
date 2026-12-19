import type { MonthlyClosure } from '../types/monthlyClosure';
import type { Ticket } from '../types/ticket';
import type { TimeEntry } from '../types/timeEntry';

export function monthlyClosureId(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function isDateInClosedMonth(date: string, closures: MonthlyClosure[]): boolean {
  return closures.some(
    (closure) =>
      closure.year === Number(date.slice(0, 4)) &&
      closure.month === Number(date.slice(5, 7)),
  );
}

function monthKey(date: string): string {
  return date.slice(0, 7);
}

function dateInMonth(date: string, year: number, month: number): boolean {
  return monthKey(date) === monthlyClosureId(year, month);
}

export function getOpenAccountingMonth(
  today: string,
  entries: TimeEntry[],
  closures: MonthlyClosure[],
): { year: number; month: number } {
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));
  const previousDate = new Date(currentYear, currentMonth - 2, 1);
  const previous = {
    year: previousDate.getFullYear(),
    month: previousDate.getMonth() + 1,
  };
  const previousHasActivity = entries.some((entry) =>
    dateInMonth(entry.date, previous.year, previous.month),
  );
  const previousIsClosed = closures.some(
    (closure) => closure.year === previous.year && closure.month === previous.month,
  );

  return previousHasActivity && !previousIsClosed
    ? previous
    : { year: currentYear, month: currentMonth };
}

export function moveDateToMonth(date: string, year: number, month: number): string {
  const requestedDay = Number(date.slice(8, 10));
  const lastDay = new Date(year, month, 0).getDate();
  const day = Math.min(requestedDay, lastDay);
  return `${monthlyClosureId(year, month)}-${String(day).padStart(2, '0')}`;
}

export function getAccountingDate(
  requestedDate: string,
  today: string,
  entries: TimeEntry[],
  closures: MonthlyClosure[],
): string {
  const month = getOpenAccountingMonth(today, entries, closures);
  return moveDateToMonth(requestedDate, month.year, month.month);
}

export function ticketBelongsToClosedMonth(
  ticket: Ticket,
  entries: TimeEntry[],
  closures: MonthlyClosure[],
): boolean {
  const ticketEntries = entries.filter((entry) => entry.ticketId === ticket.id);
  if (ticketEntries.length === 0) {
    return isDateInClosedMonth(ticket.createdAt, closures);
  }
  return ticketEntries.every((entry) => isDateInClosedMonth(entry.date, closures));
}
