import assert from 'node:assert/strict';
import test from 'node:test';
import { backupSchema } from '../src/schemas/backup.schema.ts';
import { freezeRunningTimersForBackup } from '../src/utils/timerBackup.ts';
import { PROJECT_COLORS } from '../src/constants/projectColors.ts';

const legacyBackup = {
  version: 2,
  exportedAt: '2026-12-19T10:05:00.000Z',
  projects: [],
  tickets: [],
  timeEntries: [],
  settings: null,
};

test('acepta backups antiguos sin sesiones de timer', () => {
  const result = backupSchema.parse(legacyBackup);
  assert.deepEqual(result.timerSessions, []);
  assert.deepEqual(result.monthlyClosures, []);
});

test('conserva colores elegidos y acepta proyectos anteriores sin color', () => {
  const project = { id: 'project-1', name: 'Proyecto', active: true, createdAt: '2026-12-19T10:00:00.000Z' };
  const data = backupSchema.parse({
    ...legacyBackup,
    projects: [project, { ...project, id: 'project-2', color: PROJECT_COLORS[4] }],
  });
  assert.equal(data.projects[0].color, undefined);
  assert.equal(data.projects[1].color, PROJECT_COLORS[4]);
  assert.equal(backupSchema.safeParse({ ...legacyBackup, projects: [{ ...project, color: '#123456' }] }).success, false);
});

test('un timer en marcha se congela como pausado en el timestamp del backup', () => {
  const running = {
    id: 'timer-1',
    ticketId: 'ticket-1',
    projectId: 'project-1',
    hourlyRate: 42,
    status: 'running',
    startedAt: '2026-12-19T10:00:00.000Z',
    currentSegmentStartedAt: '2026-12-19T10:00:00.000Z',
    accumulatedMs: 30_000,
    stoppedAt: null,
    stoppedDate: null,
  };

  const [frozen] = freezeRunningTimersForBackup([running], '2026-12-19T10:05:00.000Z');
  assert.equal(frozen.status, 'paused');
  assert.equal(frozen.currentSegmentStartedAt, null);
  assert.equal(frozen.accumulatedMs, 330_000);
  assert.equal(running.status, 'running');
});

test('valida sesiones de timer en backups v3', () => {
  const paused = {
    id: 'timer-1',
    ticketId: 'ticket-1',
    projectId: 'project-1',
    hourlyRate: 42,
    status: 'paused',
    startedAt: '2026-12-19T10:00:00.000Z',
    currentSegmentStartedAt: null,
    accumulatedMs: 30_000,
    stoppedAt: null,
    stoppedDate: null,
  };
  const result = backupSchema.parse({
    ...legacyBackup,
    version: 3,
    timerSessions: [{ ...paused, status: 'stopped-draft', currentSegmentStartedAt: null, stoppedAt: '2026-12-19T10:05:00.000Z', stoppedDate: '2026-12-19', description: 'Trabajo del timer' }],
  });
  assert.equal(result.timerSessions[0].status, 'stopped-draft');
  assert.equal(result.timerSessions[0].description, 'Trabajo del timer');
  assert.throws(() => backupSchema.parse({
    ...legacyBackup,
    version: 3,
    timerSessions: [paused, { ...paused, id: 'timer-2', status: 'running', currentSegmentStartedAt: '2026-12-19T10:00:00.000Z' }],
  }));
});
