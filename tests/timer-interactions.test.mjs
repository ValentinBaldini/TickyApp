import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatTimerDocumentTitle,
  getTimerStartBehavior,
  LONG_TIMER_WARNING_MS,
  shouldHandleTimerShortcut,
} from '../src/utils/timerInteractions.ts';

test('el atajo T solo se ejecuta en un contexto seguro', () => {
  assert.equal(shouldHandleTimerShortcut({ key: 't' }), true);
  assert.equal(shouldHandleTimerShortcut({ key: 'T' }), true);
  for (const tagName of ['input', 'textarea', 'select']) {
    assert.equal(shouldHandleTimerShortcut({ key: 't', target: { tagName } }), false);
  }
  assert.equal(shouldHandleTimerShortcut({ key: 't', target: { isContentEditable: true } }), false);
  assert.equal(shouldHandleTimerShortcut({ key: 't', dialogOpen: true }), false);
  assert.equal(shouldHandleTimerShortcut({ key: 't', ctrlKey: true }), false);
  assert.equal(shouldHandleTimerShortcut({ key: 't', repeat: true }), false);
});

test('solicitar otro ticket requiere confirmación y el mismo timer no se duplica', () => {
  const active = { ticketId: 'ticket-1', projectId: 'project-1' };
  assert.equal(getTimerStartBehavior(null, active), 'start');
  assert.equal(getTimerStartBehavior(active, active), 'already-running');
  assert.equal(getTimerStartBehavior(active, { ticketId: 'ticket-2', projectId: 'project-1' }), 'confirm-switch');
});

test('el título usa horas y minutos y la advertencia larga queda en ocho horas', () => {
  assert.equal(formatTimerDocumentTitle(3 * 60 * 60_000 + 7 * 60_000 + 59_000), '▶ 03:07 · Ticky');
  assert.equal(LONG_TIMER_WARNING_MS, 8 * 60 * 60_000);
});
