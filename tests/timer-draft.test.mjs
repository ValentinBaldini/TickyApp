import assert from 'node:assert/strict';
import test from 'node:test';
import { createTimerDraftService, TimerDraftError } from '../src/services/timerDraft.service.ts';

const draft = (overrides = {}) => ({
  id: 'timer-1',
  ticketId: 'ticket-1',
  projectId: 'project-1',
  hourlyRate: 42.5,
  status: 'stopped-draft',
  startedAt: '2026-12-19T10:00:00.000Z',
  currentSegmentStartedAt: null,
  accumulatedMs: 3_600_000,
  stoppedAt: '2026-12-19T11:00:00.000Z',
  stoppedDate: '2026-12-19',
  description: 'Revisión',
  ...overrides,
});

function createPersistence({ session = draft(), closures = [], entries = [] } = {}) {
  const sessions = new Map(session ? [[session.id, session]] : []);
  const timeEntries = [...entries];
  const ticket = { id: 'ticket-1', projectId: 'project-1', code: 'TK-1', title: 'Trabajo', active: false, createdAt: '2026-01-01T00:00:00.000Z' };
  const transaction = {
    getSession: async (id) => sessions.get(id),
    getTicket: async (id) => id === ticket.id ? ticket : undefined,
    listEntries: async () => [...timeEntries],
    listClosures: async () => [...closures],
    addTimeEntry: async (entry) => { timeEntries.push(entry); },
    putSession: async (value) => { sessions.set(value.id, value); },
    deleteSession: async (id) => { sessions.delete(id); },
  };
  return {
    sessions,
    timeEntries,
    transaction: async (operation) => operation(transaction),
  };
}

function createService(persistence) {
  return createTimerDraftService(persistence, () => '2026-12-19', () => '2026-12-19T11:01:00.000Z');
}

test('guarda una carga una sola vez y conserva ticket inactivo, tarifa, fecha y duración exacta', async () => {
  const persistence = createPersistence();
  const service = createService(persistence);
  const result = await service.saveAsTimeEntry('timer-1');

  assert.equal(result.ticketId, 'ticket-1');
  assert.equal(result.date, '2026-12-19');
  assert.equal(result.hours, 1);
  assert.equal(result.hourlyRate, 42.5);
  assert.equal(result.description, 'Revisión');
  assert.equal(persistence.sessions.has('timer-1'), false);
  assert.equal(persistence.timeEntries.length, 1);
  await assert.rejects(service.saveAsTimeEntry('timer-1'), /ya se haya guardado/);
  assert.equal(persistence.timeEntries.length, 1);
});

test('persiste la descripción y puede recuperarse el borrador antes de confirmarlo', async () => {
  const persistence = createPersistence();
  const service = createService(persistence);
  await service.updateDescription('timer-1', '  Preparar informe  ');

  const recovered = await persistence.transaction(({ getSession }) => getSession('timer-1'));
  assert.equal(recovered.status, 'stopped-draft');
  assert.equal(recovered.description, 'Preparar informe');
  assert.equal(persistence.timeEntries.length, 0);
});

test('acepta 1 ms sin redondear y rechaza una duración cero sin perder el borrador', async () => {
  const oneMillisecond = createPersistence({ session: draft({ accumulatedMs: 1 }) });
  const result = await createService(oneMillisecond).saveAsTimeEntry('timer-1');
  assert.equal(result.hours, 1 / 3_600_000);

  const zero = createPersistence({ session: draft({ accumulatedMs: 0 }) });
  await assert.rejects(createService(zero).saveAsTimeEntry('timer-1'), TimerDraftError);
  assert.equal(zero.sessions.has('timer-1'), true);
  assert.equal(zero.timeEntries.length, 0);
});

test('un mes cerrado bloquea la carga y conserva el borrador para reintentar', async () => {
  const persistence = createPersistence({ closures: [{ id: '2026-12', year: 2026, month: 12, closedAt: '2026-12-19T10:00:00.000Z' }] });
  await assert.rejects(createService(persistence).saveAsTimeEntry('timer-1'), /mes contable está cerrado/);
  assert.equal(persistence.sessions.has('timer-1'), true);
  assert.equal(persistence.timeEntries.length, 0);
});

test('descartar el borrador recuperado elimina solo el borrador y no crea una carga', async () => {
  const persistence = createPersistence();
  const service = createService(persistence);
  await service.updateDescription('timer-1', 'Pendiente');
  await persistence.transaction(async ({ deleteSession }) => deleteSession('timer-1'));
  assert.equal(persistence.sessions.has('timer-1'), false);
  assert.equal(persistence.timeEntries.length, 0);
});
