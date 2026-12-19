import { z } from 'zod';
import { db, SETTINGS_ID } from '../db/database';
import { todayISO } from '../utils/dates';

const projectRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  active: z.boolean(),
  createdAt: z.string(),
});

const ticketRecordSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  code: z.string(),
  title: z.string(),
  active: z.boolean(),
  createdAt: z.string(),
});

const timeEntryRecordSchema = z.object({
  id: z.string(),
  ticketId: z.string(),
  date: z.string(),
  hours: z.number(),
  hourlyRate: z.number(),
  description: z.string().optional(),
  createdAt: z.string(),
});

const settingsRecordSchema = z.object({
  id: z.string(),
  defaultHourlyRate: z.number(),
  dailyTargetHours: z.number().positive().optional(),
  updatedAt: z.string(),
});

const monthlyClosureRecordSchema = z.object({
  id: z.string(),
  year: z.number().int().min(1),
  month: z.number().int().min(1).max(12),
  closedAt: z.string(),
});

export const backupSchema = z.object({
  version: z.union([z.literal(1), z.literal(2)]),
  exportedAt: z.string(),
  projects: z.array(projectRecordSchema),
  tickets: z.array(ticketRecordSchema),
  timeEntries: z.array(timeEntryRecordSchema),
  settings: settingsRecordSchema.nullable(),
  monthlyClosures: z.array(monthlyClosureRecordSchema).optional().default([]),
});

export type BackupData = z.infer<typeof backupSchema>;

export async function exportBackup(): Promise<void> {
  const [projects, tickets, timeEntries, settings, monthlyClosures] = await Promise.all([
    db.projects.toArray(),
    db.tickets.toArray(),
    db.timeEntries.toArray(),
    db.settings.toArray(),
    db.monthlyClosures.toArray(),
  ]);

  const data: BackupData = {
    version: 2,
    exportedAt: new Date().toISOString(),
    projects,
    tickets,
    timeEntries,
    settings: settings.find((setting) => setting.id === SETTINGS_ID) ?? null,
    monthlyClosures,
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const { saveOrDownload } = await import('../utils/desktop');
  await saveOrDownload(`control-horas-backup-${todayISO()}.json`, blob);
}

export async function importBackup(file: File): Promise<{ data: BackupData }> {
  const text = await file.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  const result = backupSchema.safeParse(json);
  if (!result.success) {
    throw new Error('El archivo no tiene el formato de backup de Control de Horas.');
  }
  return { data: result.data };
}

export async function replaceAllData(data: BackupData): Promise<void> {
  await db.transaction(
    'rw',
    db.projects,
    db.tickets,
    db.timeEntries,
    db.settings,
    db.monthlyClosures,
    async () => {
      await Promise.all([
        db.projects.clear(),
        db.tickets.clear(),
        db.timeEntries.clear(),
        db.settings.clear(),
        db.monthlyClosures.clear(),
      ]);
      await Promise.all([
        db.projects.bulkAdd([...data.projects]),
        db.tickets.bulkAdd([...data.tickets]),
        db.timeEntries.bulkAdd([...data.timeEntries]),
        data.settings
          ? db.settings.bulkAdd([data.settings])
          : Promise.resolve(),
        db.monthlyClosures.bulkAdd([...data.monthlyClosures]),
      ]);
    },
  );
}
