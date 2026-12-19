import Dexie, { type Table } from 'dexie';
import type { Project } from '../types/project';
import type { Ticket } from '../types/ticket';
import type { TimeEntry } from '../types/timeEntry';
import type { Settings } from '../types/settings';
import type { MonthlyClosure } from '../types/monthlyClosure';
import type { TimerSession } from '../types/timerSession';
import { generateId } from '../utils/id';
import {
  getOpenAccountingMonth,
  monthlyClosureId,
  moveDateToMonth,
} from '../utils/monthlyClosures';
import { todayISO } from '../utils/dates';

class ControlHorasDatabase extends Dexie {
  projects!: Table<Project, string>;
  tickets!: Table<Ticket, string>;
  timeEntries!: Table<TimeEntry, string>;
  settings!: Table<Settings, string>;
  monthlyClosures!: Table<MonthlyClosure, string>;
  timerSessions!: Table<TimerSession, string>;

  constructor() {
    super('control-horas');
    this.version(1).stores({
      projects: 'id, name, active, createdAt',
      tickets: 'id, projectId, code, active, createdAt',
      timeEntries: 'id, ticketId, date, createdAt',
      settings: 'id',
    });
    this.version(2).stores({
      projects: 'id, name, active, createdAt',
      tickets: 'id, projectId, code, active, createdAt',
      timeEntries: 'id, ticketId, date, createdAt',
      settings: 'id',
      monthlyClosures: 'id, year, month, closedAt',
    });
    this.version(3).stores({
      projects: 'id, name, active, createdAt',
      tickets: 'id, projectId, code, active, createdAt',
      timeEntries: 'id, ticketId, date, createdAt',
      settings: 'id',
      monthlyClosures: 'id, year, month, closedAt',
      timerSessions: 'id, ticketId, status, startedAt',
    });
  }
}

export const db = new ControlHorasDatabase();

export const SETTINGS_ID = 'app';

// ---------------------------------------------------------------- projects

export async function createProject(data: { name: string }): Promise<Project> {
  const now = new Date().toISOString();
  const project: Project = {
    id: generateId(),
    name: data.name.trim(),
    active: true,
    createdAt: now,
  };
  await db.projects.add(project);
  return project;
}

export async function updateProject(
  id: string,
  data: Partial<Pick<Project, 'name' | 'active'>>,
): Promise<void> {
  await db.projects.update(id, data);
}

export async function setProjectActive(id: string, active: boolean): Promise<void> {
  await db.projects.update(id, { active });
}

export async function deleteProject(
  id: string,
): Promise<{ hardDeleted: boolean }> {
  const hasTickets = (await db.tickets.where('projectId').equals(id).count()) > 0;
  if (hasTickets) {
    await db.projects.update(id, { active: false });
    return { hardDeleted: false };
  }
  await db.projects.delete(id);
  return { hardDeleted: true };
}

// ----------------------------------------------------------------- tickets

export async function createTicket(data: {
  projectId: string;
  code: string;
  title: string;
}): Promise<Ticket> {
  const ticket: Ticket = {
    id: generateId(),
    projectId: data.projectId,
    code: data.code.trim().toUpperCase(),
    title: data.title.trim(),
    active: true,
    createdAt: new Date().toISOString(),
  };
  await db.tickets.add(ticket);
  return ticket;
}

export async function updateTicket(
  id: string,
  data: Partial<Pick<Ticket, 'projectId' | 'code' | 'title' | 'active'>>,
): Promise<void> {
  const patch: Partial<Ticket> = {};
  if (data.projectId !== undefined) patch.projectId = data.projectId;
  if (data.code !== undefined) patch.code = data.code.trim().toUpperCase();
  if (data.title !== undefined) patch.title = data.title.trim();
  if (data.active !== undefined) patch.active = data.active;
  await db.tickets.update(id, patch);
}

export async function setTicketActive(id: string, active: boolean): Promise<void> {
  await db.tickets.update(id, { active });
}

export async function deleteTicket(
  id: string,
): Promise<{ hardDeleted: boolean }> {
  return db.transaction(
    'rw',
    db.tickets,
    db.timeEntries,
    db.timerSessions,
    async () => {
      const [entryCount, sessionCount] = await Promise.all([
        db.timeEntries.where('ticketId').equals(id).count(),
        db.timerSessions.where('ticketId').equals(id).count(),
      ]);
      if (entryCount > 0 || sessionCount > 0) {
        await db.tickets.update(id, { active: false });
        return { hardDeleted: false };
      }
      await db.tickets.delete(id);
      return { hardDeleted: true };
    },
  );
}

// -------------------------------------------------------------- time entries

export async function createTimeEntry(data: {
  ticketId: string;
  date: string;
  hours: number;
  hourlyRate: number;
  description?: string;
}): Promise<TimeEntry> {
  const [entries, closures] = await Promise.all([
    db.timeEntries.toArray(),
    db.monthlyClosures.toArray(),
  ]);
  const accountingMonth = getOpenAccountingMonth(todayISO(), entries, closures);
  const accountingDate = moveDateToMonth(
    data.date,
    accountingMonth.year,
    accountingMonth.month,
  );
  await assertMonthIsOpen(accountingDate);
  const entry: TimeEntry = {
    id: generateId(),
    ticketId: data.ticketId,
    date: accountingDate,
    hours: data.hours,
    hourlyRate: data.hourlyRate,
    description: data.description?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
  await db.timeEntries.add(entry);
  return entry;
}

export async function updateTimeEntry(
  id: string,
  data: Partial<
    Pick<TimeEntry, 'ticketId' | 'date' | 'hours' | 'hourlyRate' | 'description'>
  >,
): Promise<void> {
  const existing = await db.timeEntries.get(id);
  if (!existing) throw new Error('No se encontró la carga a modificar.');
  await assertMonthIsOpen(existing.date);
  if (data.date !== undefined) await assertMonthIsOpen(data.date);
  const patch: Partial<TimeEntry> = {};
  if (data.ticketId !== undefined) patch.ticketId = data.ticketId;
  if (data.date !== undefined) patch.date = data.date;
  if (data.hours !== undefined) patch.hours = data.hours;
  if (data.hourlyRate !== undefined) patch.hourlyRate = data.hourlyRate;
  if (data.description !== undefined) {
    patch.description = data.description.trim() || undefined;
  }
  await db.timeEntries.update(id, patch);
}

export async function deleteTimeEntry(id: string): Promise<void> {
  const entry = await db.timeEntries.get(id);
  if (!entry) return;
  await assertMonthIsOpen(entry.date);
  await db.timeEntries.delete(id);
}

// ----------------------------------------------------------- monthly closures

function monthFromDate(date: string): { year: number; month: number } {
  return { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) };
}

async function assertMonthIsOpen(date: string): Promise<void> {
  const { year, month } = monthFromDate(date);
  const closure = await db.monthlyClosures.get(monthlyClosureId(year, month));
  if (closure) {
    throw new Error(
      'El mes de esta carga está cerrado. Reabrilo desde el Dashboard para modificarlo.',
    );
  }
}

export async function closeMonth(year: number, month: number): Promise<void> {
  await db.monthlyClosures.put({
    id: monthlyClosureId(year, month),
    year,
    month,
    closedAt: new Date().toISOString(),
  });
}

export async function reopenMonth(year: number, month: number): Promise<void> {
  await db.monthlyClosures.delete(monthlyClosureId(year, month));
}

// ---------------------------------------------------------------- settings

export async function getSettings(): Promise<Settings | undefined> {
  return db.settings.get(SETTINGS_ID);
}

export async function saveDefaultHourlyRate(rate: number): Promise<void> {
  const current = await getSettings();
  await db.settings.put({
    id: SETTINGS_ID,
    defaultHourlyRate: rate,
    dailyTargetHours: current?.dailyTargetHours,
    updatedAt: new Date().toISOString(),
  });
}

export async function saveSettings(data: {
  defaultHourlyRate: number;
  dailyTargetHours: number;
}): Promise<void> {
  await db.settings.put({
    id: SETTINGS_ID,
    defaultHourlyRate: data.defaultHourlyRate,
    dailyTargetHours: data.dailyTargetHours,
    updatedAt: new Date().toISOString(),
  });
}
