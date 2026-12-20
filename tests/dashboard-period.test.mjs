import assert from 'node:assert/strict';
import test from 'node:test';
import { getDefaultDashboardPeriod, sumHoursForDate } from '../src/utils/dashboardPeriod.ts';

test('prefiere el mes actual cuando ya tiene actividad', () => {
  assert.deepEqual(getDefaultDashboardPeriod(['2026-12-03', '2026-10-17'], new Date(2026, 11, 19)), { year: 2026, month: 12 });
});

test('elige el mes del registro más reciente si el actual está vacío', () => {
  assert.deepEqual(getDefaultDashboardPeriod(['2026-11-02', '2025-12-10'], new Date(2026, 11, 19)), { year: 2026, month: 11 });
});

test('sin cargas conserva el período actual', () => {
  assert.deepEqual(getDefaultDashboardPeriod([], new Date(2026, 11, 19)), { year: 2026, month: 12 });
});

test('suma todas las cargas del día y no incluye otras fechas', () => {
  assert.equal(sumHoursForDate([
    { date: '2026-12-19', hours: 1.25 },
    { date: '2026-12-18', hours: 4 },
    { date: '2026-12-19', hours: 0.75 },
  ], '2026-12-19'), 2);
});
