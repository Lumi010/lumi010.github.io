export const STATUSES = ['Planned', 'Preparing', 'Submitted', 'Closed'];
export const KINDS = ['Scholarship', 'Degree', 'Job', 'Paid project', 'Startup programme'];

function requiredText(value, maximum, label) {
  if (typeof value !== 'string' || !value.trim() || value.length > maximum) {
    throw new Error(label + ' is required and must be at most ' + maximum + ' characters.');
  }
  return value.trim();
}

export function validateRecord(record) {
  if (!record || typeof record !== 'object') throw new Error('An application record is invalid.');
  const { id, title, organization, kind, status, deadline, source = '', next = '' } = record;
  if (!STATUSES.includes(status) || !KINDS.includes(kind)) throw new Error('Invalid status or application type.');
  if (typeof deadline !== 'string' || (deadline && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(deadline) ||
    !Number.isFinite(Date.parse(deadline)) || new Date(deadline).toISOString() !== deadline))) {
    throw new Error('The deadline must be a valid UTC date.');
  }
  if (typeof next !== 'string' || next.length > 400 || typeof source !== 'string' || source.length > 1200) {
    throw new Error('The next step or source link is too long.');
  }
  if (source) {
    let url;
    try { url = new URL(source); } catch { throw new Error('Enter a complete source URL.'); }
    if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Source links must use HTTP or HTTPS.');
  }
  return {
    id: requiredText(id, 80, 'ID'), title: requiredText(title, 100, 'Title'),
    organization: requiredText(organization, 100, 'Organization'), kind, status, deadline,
    source, next: next.trim(), sample: record.sample === true
  };
}

export function parseBackup(text) {
  if (text.length > 1_000_000) throw new Error('Backup exceeds the 1 MB limit.');
  const document = JSON.parse(text);
  if (document?.version !== 1 || !Array.isArray(document.records) || document.records.length > 1000) {
    throw new Error('Use a version 1 Deadline Desk backup with up to 1,000 records.');
  }
  const records = document.records.map(validateRecord);
  if (new Set(records.map(record => record.id)).size !== records.length) throw new Error('Backup contains duplicate IDs.');
  return records;
}

export function isActive(record) {
  return record.status === 'Planned' || record.status === 'Preparing';
}

export function deadlineState(record, now = Date.now()) {
  if (!isActive(record)) return record.status;
  if (!record.deadline) return 'No date';
  const remaining = Date.parse(record.deadline) - now;
  if (remaining < 0) return 'Overdue';
  if (remaining <= 7 * 86_400_000) return 'Due soon';
  return 'Upcoming';
}

export function sortByDeadline(records) {
  return [...records].sort((a, b) => (a.deadline || 'z').localeCompare(b.deadline || 'z') ||
    a.title.localeCompare(b.title));
}

export function summary(records, now = Date.now()) {
  return {
    active: records.filter(isActive).length,
    soon: records.filter(record => deadlineState(record, now) === 'Due soon').length,
    overdue: records.filter(record => deadlineState(record, now) === 'Overdue').length,
    submitted: records.filter(record => record.status === 'Submitted').length
  };
}

const escapeCalendarText = value => value.replaceAll('\\', '\\\\').replaceAll('\n', '\\n')
  .replaceAll('\r', '').replaceAll(',', '\\,').replaceAll(';', '\\;');

function foldLine(line) {
  const encoder = new TextEncoder();
  let current = '';
  let bytes = 0;
  const folded = [];
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      folded.push(current);
      current = ' ';
      bytes = 1;
    }
    current += character;
    bytes += size;
  }
  return [...folded, current].join('\r\n');
}

const icsDate = iso => iso.replace(/[-:]|\.\d{3}/g, '');

export function calendarFor(records, stamp = new Date().toISOString()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Deadline Desk//Application deadlines//EN', 'CALSCALE:GREGORIAN'];
  for (const record of sortByDeadline(records)) {
    if (!record.deadline || !isActive(record)) continue;
    lines.push('BEGIN:VEVENT', 'UID:' + encodeURIComponent(record.id) + '@deadline-desk.local',
      'DTSTAMP:' + icsDate(stamp), 'DTSTART:' + icsDate(record.deadline),
      'SUMMARY:' + escapeCalendarText(record.title),
      'DESCRIPTION:' + escapeCalendarText([record.organization, record.next, record.source].filter(Boolean).join('\n')),
      'END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR'].map(foldLine).join('\r\n') + '\r\n';
}

export function sampleRecords(now = Date.now()) {
  const demo = [
    ['Research master’s', 'Example University', 'Degree', 'Preparing', 2, 'Request the faculty letter'],
    ['Data engineering fellowship', 'Example Foundation', 'Scholarship', 'Planned', 5, 'Check the English evidence'],
    ['Backend graduate role', 'Example Studio', 'Job', 'Submitted', -3, 'Save the confirmation email'],
    ['Audio review batch', 'Example Lab', 'Paid project', 'Preparing', 1, 'Confirm how approved minutes are paid'],
    ['Software apprenticeship', 'Example Employer', 'Job', 'Planned', 10, 'Find a current job description']
  ];
  return demo.map(([title, organization, kind, status, days, next], index) => validateRecord({
    id: 'demo-' + index, title, organization, kind, status, next, sample: true,
    deadline: new Date(now + days * 86_400_000).toISOString()
  }));
}
