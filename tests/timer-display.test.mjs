import assert from 'node:assert/strict';
import test from 'node:test';
import { formatTimerDuration } from '../src/utils/timerDisplay.ts';

test('formatea duración en HH:MM:SS y no limita las horas a 24', () => {
  assert.equal(formatTimerDuration(0), '00:00:00');
  assert.equal(formatTimerDuration(3_723_000), '01:02:03');
  assert.equal(formatTimerDuration(90_061_000), '25:01:01');
});
