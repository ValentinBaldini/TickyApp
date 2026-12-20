export type DashboardPeriod = { year: number; month: number };

export function getDefaultDashboardPeriod(
  entryDates: readonly string[],
  today: Date = new Date(),
): DashboardPeriod {
  const currentPeriod = { year: today.getFullYear(), month: today.getMonth() + 1 };
  const currentMonthPrefix = `${currentPeriod.year}-${String(currentPeriod.month).padStart(2, '0')}`;
  if (entryDates.some((date) => date.startsWith(`${currentMonthPrefix}-`))) return currentPeriod;

  const newestDate = [...entryDates].sort((a, b) => b.localeCompare(a))[0];
  if (!newestDate || !/^\d{4}-\d{2}-\d{2}$/.test(newestDate)) return currentPeriod;
  return { year: Number(newestDate.slice(0, 4)), month: Number(newestDate.slice(5, 7)) };
}

export function sumHoursForDate(
  entries: readonly { date: string; hours: number }[],
  date: string,
): number {
  return entries.reduce((total, entry) => total + (entry.date === date ? entry.hours : 0), 0);
}
