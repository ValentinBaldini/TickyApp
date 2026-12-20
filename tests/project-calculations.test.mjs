import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateProjectMonthTotals } from '../src/utils/calculations.ts';

test('calcula horas y USD del mes seleccionado con la tarifa guardada en cada carga', () => {
  const totals = calculateProjectMonthTotals(
    [
      { id: 'entry-1', ticketId: 'ticket-1', date: '2026-12-02', hours: 2, hourlyRate: 40, createdAt: '' },
      { id: 'entry-2', ticketId: 'ticket-2', date: '2026-12-15', hours: 1.5, hourlyRate: 60, createdAt: '' },
      { id: 'entry-old-month', ticketId: 'ticket-1', date: '2026-11-30', hours: 8, hourlyRate: 99, createdAt: '' },
      { id: 'entry-old-year', ticketId: 'ticket-1', date: '2025-12-02', hours: 7, hourlyRate: 99, createdAt: '' },
    ],
    [
      { id: 'ticket-1', projectId: 'project-1', code: 'A-1', title: 'Uno', active: true, createdAt: '' },
      { id: 'ticket-2', projectId: 'project-1', code: 'A-2', title: 'Dos', active: false, createdAt: '' },
    ],
    2026,
    12,
  );

  assert.deepEqual(totals.get('project-1'), { hours: 3.5, usd: 170, ticketCount: 2 });
});

test('incluye proyectos con tickets sin actividad del mes y conserva cero para sus métricas', () => {
  const totals = calculateProjectMonthTotals(
    [],
    [{ id: 'ticket-1', projectId: 'project-1', code: 'A-1', title: 'Uno', active: true, createdAt: '' }],
    2026,
    12,
  );

  assert.deepEqual(totals.get('project-1'), { hours: 0, usd: 0, ticketCount: 1 });
  assert.equal(totals.has('project-without-tickets'), false);
});
