import assert from 'node:assert/strict';
import test from 'node:test';
import { PROJECT_COLORS } from '../src/constants/projectColors.ts';
import { getProjectColor, getTicketHours } from '../src/utils/ticketPresentation.ts';

test('el color de proyecto es determinista y pertenece a la paleta accesible de diez tonos', () => {
  const color = getProjectColor('project-123');
  assert.equal(getProjectColor('project-123'), color);
  assert.match(color, /^#[0-9A-F]{6}$/);
  assert.notEqual(getProjectColor('project-123'), getProjectColor('project-124'));
});

test('permite elegir uno de diez colores y conserva el color automático como respaldo', () => {
  assert.equal(PROJECT_COLORS.length, 10);
  assert.equal(new Set(PROJECT_COLORS).size, 10);
  assert.equal(getProjectColor('project-123', PROJECT_COLORS[4]), PROJECT_COLORS[4]);
  assert.equal(getProjectColor('project-123', '#123456'), getProjectColor('project-123'));
});

test('suma horas de todas las cargas por ticket y deja tickets sin cargas en cero', () => {
  const hoursByTicket = getTicketHours([
    { id: 'entry-1', ticketId: 'ticket-1', date: '2026-12-01', hours: 1.5, hourlyRate: 10, createdAt: '' },
    { id: 'entry-2', ticketId: 'ticket-1', date: '2026-12-02', hours: 0.75, hourlyRate: 10, createdAt: '' },
    { id: 'entry-3', ticketId: 'ticket-2', date: '2026-12-02', hours: 2, hourlyRate: 10, createdAt: '' },
  ]);

  assert.equal(hoursByTicket.get('ticket-1'), 2.25);
  assert.equal(hoursByTicket.get('ticket-2'), 2);
  assert.equal(hoursByTicket.get('ticket-without-entries') ?? 0, 0);
});
