import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatDuration,
  parseDurationToHours,
} from '../src/utils/duration.ts';

test('interpreta duraciones con horas y minutos', () => {
  assert.equal(parseDurationToHours('1h 30m'), 1.5);
  assert.equal(parseDurationToHours('2h 40m'), 160 / 60);
  assert.equal(parseDurationToHours('30m'), 0.5);
  assert.equal(parseDurationToHours('2h'), 2);
});

test('tolera espacios, mayúsculas y normaliza minutos acumulados', () => {
  assert.equal(parseDurationToHours(' 1 H  30 M '), 1.5);
  assert.equal(parseDurationToHours('90m'), 1.5);
  assert.equal(parseDurationToHours('1h90m'), 2.5);
});

test('rechaza decimales y formatos incompletos', () => {
  assert.equal(parseDurationToHours('1.5'), null);
  assert.equal(parseDurationToHours('1.5h'), null);
  assert.equal(parseDurationToHours('1h 30'), null);
  assert.equal(parseDurationToHours(''), null);
});

test('formatea horas decimales con notación natural', () => {
  assert.equal(formatDuration(1.5), '1h 30m');
  assert.equal(formatDuration(160 / 60), '2h 40m');
  assert.equal(formatDuration(0.5), '30m');
  assert.equal(formatDuration(2), '2h');
  assert.equal(formatDuration(2.3), '2h 18m');
});
