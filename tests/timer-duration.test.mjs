import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateTimerDurationMs } from '../src/utils/timerDuration.ts';

test('calcula duración desde el segmento persistido al recuperar una sesión', () => {
  const session = {
    status: 'running',
    currentSegmentStartedAt: '2026-12-19T10:00:00.000Z',
    accumulatedMs: 1_200_000,
  };

  assert.equal(calculateTimerDurationMs(session, '2026-12-19T10:05:00.000Z'), 1_500_000);
});

test('una sesión pausada solo usa tiempo acumulado', () => {
  const session = {
    status: 'paused',
    currentSegmentStartedAt: null,
    accumulatedMs: 1_500_000,
  };

  assert.equal(calculateTimerDurationMs(session, '2026-12-19T10:05:00.000Z'), 1_500_000);
});

test('rechaza un segmento en marcha sin timestamp o con reloj retrocedido', () => {
  assert.throws(
    () => calculateTimerDurationMs({
      status: 'running',
      currentSegmentStartedAt: null,
      accumulatedMs: 0,
    }),
    /no tiene inicio de segmento/,
  );
  assert.throws(
    () => calculateTimerDurationMs({
      status: 'running',
      currentSegmentStartedAt: '2026-12-19T10:05:00.000Z',
      accumulatedMs: 0,
    }, '2026-12-19T10:04:59.999Z'),
    /anterior al inicio/,
  );
});
