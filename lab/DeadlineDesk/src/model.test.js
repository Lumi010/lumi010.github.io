import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBackup, validateRecord, calendarFor, summary } from './model.js';

const stamp = '2027-01-01T00:00:00.000Z';
const record = validateRecord({ id: 'one', title: 'Data, systems; lab', organization: 'Example',
  kind: 'Scholarship', status: 'Preparing', deadline: '2027-01-04T09:00:00.000Z', next: 'First\nSecond' });

test('calendar uses absolute UTC, escapes text, folds UTF-8, and skips completed records', () => {
  const long = { ...record, id: 'two', next: 'اردو '.repeat(30) };
  const calendar = calendarFor([record, long, { ...record, id: 'done', status: 'Submitted' }], stamp);
  assert.match(calendar, /DTSTART:20270104T090000Z/);
  assert.ok(calendar.includes('SUMMARY:Data\\, systems\\; lab'));
  assert.ok(calendar.includes('First\\nSecond'));
  assert.ok(!calendar.includes('UID:done'));
  assert.ok(calendar.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
});

test('backup rejects duplicate IDs, invalid dates and unsafe source schemes', () => {
  assert.throws(() => parseBackup(JSON.stringify({ version: 1, records: [record, record] })), /duplicate/);
  assert.throws(() => validateRecord({ ...record, deadline: '2027-02-30T09:00:00.000Z' }), /deadline/);
  assert.throws(() => validateRecord({ ...record, source: 'javascript:alert(1)' }), /HTTP/);
});

test('summary counts due, overdue, and submitted independently', () => {
  const late = { ...record, id: 'late', deadline: '2026-12-31T23:59:00.000Z' };
  assert.deepEqual(summary([record, late, { ...record, id: 'done', status: 'Submitted' }], Date.parse(stamp)),
    { active: 2, soon: 1, overdue: 1, submitted: 1 });
});
