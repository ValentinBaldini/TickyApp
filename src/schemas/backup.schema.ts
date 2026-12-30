import { z } from 'zod';
import { PROJECT_COLORS } from '../constants/projectColors.ts';
import type { TimerSession } from '../types/timerSession';

const projectRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.enum(PROJECT_COLORS).optional(),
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

const timerSessionRecordSchema: z.ZodType<TimerSession> = z.object({
  id: z.string(),
  ticketId: z.string(),
  projectId: z.string(),
  hourlyRate: z.number().finite().nonnegative(),
  status: z.enum(['running', 'paused', 'stopped-draft']),
  startedAt: z.string(),
  currentSegmentStartedAt: z.string().nullable(),
  accumulatedMs: z.number().int().nonnegative().safe(),
  stoppedAt: z.string().nullable(),
  stoppedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  description: z.string().max(500).optional(),
}).superRefine((session, context) => {
  if (session.status === 'running' && !session.currentSegmentStartedAt) {
    context.addIssue({ code: 'custom', message: 'El timer en marcha no tiene un segmento actual.' });
  }
  if (session.status !== 'running' && session.currentSegmentStartedAt !== null) {
    context.addIssue({ code: 'custom', message: 'Solo un timer en marcha puede tener un segmento actual.' });
  }
  if ((session.status === 'stopped-draft') !== (session.stoppedAt !== null)) {
    context.addIssue({ code: 'custom', message: 'La fecha de detención no coincide con el estado del timer.' });
  }
  if ((session.status === 'stopped-draft') !== (session.stoppedDate !== null)) {
    context.addIssue({ code: 'custom', message: 'La fecha contable local no coincide con el estado del timer.' });
  }
});

export const backupSchema = z.object({
  version: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  exportedAt: z.string(),
  projects: z.array(projectRecordSchema),
  tickets: z.array(ticketRecordSchema),
  timeEntries: z.array(timeEntryRecordSchema),
  settings: settingsRecordSchema.nullable(),
  monthlyClosures: z.array(monthlyClosureRecordSchema).optional().default([]),
  timerSessions: z.array(timerSessionRecordSchema).optional().default([]),
}).superRefine((backup, context) => {
  const activeCount = backup.timerSessions.filter(
    (session) => session.status === 'running' || session.status === 'paused',
  ).length;
  if (activeCount > 1) {
    context.addIssue({ code: 'custom', path: ['timerSessions'], message: 'El backup contiene más de un timer activo.' });
  }
});

export type BackupData = z.infer<typeof backupSchema>;
