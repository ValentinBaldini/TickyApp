import test from 'node:test';
import assert from 'node:assert/strict';
import { groupTimeEntriesByDate } from '../src/utils/timeEntryGroups.ts';

test('groups visible time entries by date and adds each date subtotal', () => {
  const groups = groupTimeEntriesByDate([
    { id: 'a', date: '2026-12-15', hours: 1.5 },
    { id: 'b', date: '2026-12-14', hours: 2 },
    { id: 'c', date: '2026-12-15', hours: 5 },
  ]);

  assert.deepEqual(groups.map(({ date, hours, entries }) => ({ date, hours, ids: entries.map((entry) => entry.id) })), [
    { date: '2026-12-15', hours: 6.5, ids: ['a', 'c'] },
    { date: '2026-12-14', hours: 2, ids: ['b'] },
  ]);
});
