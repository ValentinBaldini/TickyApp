import assert from 'node:assert/strict';
import test from 'node:test';
import { createTimerService, TimerTransitionError } from '../src/services/timer.service.ts';

function createMemoryPersistence({ hourlyRate = 42, rateConfigured = true } = {}) {
  const sessions = new Map();
  let queue = Promise.resolve();
  const transaction = {
    listSessions: async () => [...sessions.values()],
    getSession: async (id) => sessions.get(id),
    addSession: async (session) => {
      if (sessions.has(session.id)) throw new Error('duplicate id');
      sessions.set(session.id, session);
    },
    putSession: async (session) => { sessions.set(session.id, session); },
    deleteSession: async (id) => { sessions.delete(id); },
    getTicketProjectId: async (ticketId) => ticketId === 'ticket-1' ? 'project-1' : undefined,
    projectExists: async (projectId) => projectId === 'project-1',
    getDefaultHourlyRate: async () => rateConfigured ? hourlyRate : undefined,
  };

  return {
    readSessions: async () => [...sessions.values()],
    async transaction(operation) {
      const previous = queue;
      let release;
      queue = new Promise((resolve) => { release = resolve; });
      await previous;
      try {
        return await operation(transaction);
      } finally {
        release();
      }
    },
  };
}

function createHarness() {
  let now = '2026-12-19T10:00:00.000Z';
  const persistence = createMemoryPersistence();
  return {
    persistence,
    service: createTimerService(persistence, () => now),
    setNow(value) { now = value; },
  };
}

const selection = { ticketId: 'ticket-1', projectId: 'project-1' };

test('la suspensión temporal pausa una sesión en marcha una sola vez y conserva su duración', async () => {
  const { service, setNow } = createHarness();
  assert.equal(await service.pauseIfRunning(), null);

  await service.start(selection);
  setNow('2026-12-19T10:05:00.000Z');
  const paused = await service.pauseIfRunning();
  assert.equal(paused?.status, 'paused');
  assert.equal(paused?.accumulatedMs, 300_000);

  setNow('2026-12-19T11:00:00.000Z');
  assert.equal(await service.pauseIfRunning(), null);
  assert.equal((await service.recoverState()).active?.accumulatedMs, 300_000);
});

test('valida transiciones y descarta únicamente borradores detenidos', async () => {
  const { service, setNow } = createHarness();
  await assert.rejects(service.pause(), TimerTransitionError);

  const running = await service.start(selection);
  assert.equal(running.hourlyRate, 42);
  await assert.rejects(service.resume(), TimerTransitionError);
  setNow('2026-12-19T10:01:00.000Z');
  const draft = await service.stopToDraft();
  assert.equal(draft.status, 'stopped-draft');
  assert.equal(draft.accumulatedMs, 60_000);
  assert.equal(draft.stoppedDate, '2026-12-19');
  await assert.rejects(service.stopToDraft(), TimerTransitionError);
  await assert.rejects(service.discardDraft('missing'), TimerTransitionError);
  await service.discardDraft(draft.id);
  assert.deepEqual(await service.recoverState(), { active: null, drafts: [] });
});

test('recupera la sesión tras reiniciar el servicio y acumula segmentos pausados', async () => {
  const { persistence, service, setNow } = createHarness();
  await service.start(selection);
  setNow('2026-12-19T10:03:00.000Z');
  const paused = await service.pause();
  assert.equal(paused.accumulatedMs, 180_000);
  await assert.rejects(service.start(selection), TimerTransitionError);

  const restartedService = createTimerService(persistence, () => '2026-12-19T10:20:00.000Z');
  assert.equal((await restartedService.recoverState()).active?.status, 'paused');
  assert.equal(restartedService.calculateDuration(paused), 180_000);

  const resumed = await restartedService.resume();
  const stoppedService = createTimerService(persistence, () => '2026-12-19T10:22:00.000Z');
  const draft = await stoppedService.stopToDraft();
  assert.equal(draft.accumulatedMs, 300_000);
  assert.equal(resumed.currentSegmentStartedAt, '2026-12-19T10:20:00.000Z');
});

test('pausar y reanudar conserva la duración de cada segmento', async () => {
  const { service, setNow } = createHarness();
  await service.start(selection);
  setNow('2026-12-19T10:02:00.000Z');
  const paused = await service.pause();
  setNow('2026-12-19T10:30:00.000Z');
  assert.equal(service.calculateDuration(paused), 120_000);

  await service.resume();
  setNow('2026-12-19T10:33:00.000Z');
  assert.equal((await service.stopToDraft()).accumulatedMs, 300_000);
});

test('dos inicios simultáneos crean una sola sesión activa y rechazan el segundo', async () => {
  const { service, persistence } = createHarness();
  const results = await Promise.allSettled([
    service.start(selection),
    service.start(selection),
  ]);

  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(results.filter((result) => result.status === 'rejected').length, 1);
  assert.equal((await persistence.readSessions()).length, 1);
  assert.equal((await service.recoverState()).active?.status, 'running');
});

test('no inicia una sesión que no pueda capturar la tarifa vigente', async () => {
  const persistence = createMemoryPersistence({ rateConfigured: false });
  const service = createTimerService(persistence);
  await assert.rejects(service.start(selection), /Configurá una tarifa/);
  assert.deepEqual(await persistence.readSessions(), []);
});
