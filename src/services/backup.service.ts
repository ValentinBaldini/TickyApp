import { db, SETTINGS_ID } from '../db/database';
import { todayISO } from '../utils/dates';
import { freezeRunningTimersForBackup } from '../utils/timerBackup';
import { backupSchema, type BackupData } from '../schemas/backup.schema';

export { backupSchema } from '../schemas/backup.schema';
export type { BackupData } from '../schemas/backup.schema';

export async function exportBackup(): Promise<void> {
  const [projects, tickets, timeEntries, settings, monthlyClosures, timerSessions] = await Promise.all([
    db.projects.toArray(),
    db.tickets.toArray(),
    db.timeEntries.toArray(),
    db.settings.toArray(),
    db.monthlyClosures.toArray(),
    db.timerSessions.toArray(),
  ]);

  const exportedAt = new Date().toISOString();
  const data: BackupData = {
    version: 3,
    exportedAt,
    projects,
    tickets,
    timeEntries,
    settings: settings.find((setting) => setting.id === SETTINGS_ID) ?? null,
    monthlyClosures,
    timerSessions: freezeRunningTimersForBackup(timerSessions, exportedAt),
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const { saveOrDownload } = await import('../utils/desktop');
  await saveOrDownload(`ticky-backup-${todayISO()}.json`, blob);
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
    throw new Error('El archivo no tiene el formato de copia de seguridad de Ticky.');
  }
  return {
    data: {
      ...result.data,
      timerSessions: freezeRunningTimersForBackup(result.data.timerSessions, result.data.exportedAt),
    },
  };
}

export async function replaceAllData(data: BackupData): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.projects,
      db.tickets,
      db.timeEntries,
      db.settings,
      db.monthlyClosures,
      db.timerSessions,
    ],
    async () => {
      await Promise.all([
        db.projects.clear(),
        db.tickets.clear(),
        db.timeEntries.clear(),
        db.settings.clear(),
        db.monthlyClosures.clear(),
        db.timerSessions.clear(),
      ]);
      await Promise.all([
        db.projects.bulkAdd([...data.projects]),
        db.tickets.bulkAdd([...data.tickets]),
        db.timeEntries.bulkAdd([...data.timeEntries]),
        data.settings
          ? db.settings.bulkAdd([data.settings])
          : Promise.resolve(),
        db.monthlyClosures.bulkAdd([...data.monthlyClosures]),
        db.timerSessions.bulkAdd([...data.timerSessions]),
      ]);
    },
  );
}
