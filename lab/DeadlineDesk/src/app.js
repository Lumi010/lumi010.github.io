import { STATUSES, KINDS, validateRecord, parseBackup, summary, sampleRecords, calendarFor,
  deadlineState, sortByDeadline } from './model.js';

const $ = id => document.getElementById(id);
const editor = $('editor');
const form = $('application');
const input = name => form.elements.namedItem(name);
const storageKey = 'deadline-desk:v1';
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const displayDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
let records = sampleRecords();
let editingId = null;

try {
  const saved = localStorage.getItem(storageKey);
  if (saved !== null) records = parseBackup(saved);
} catch {
  announce('Saved data was unavailable. Back up any new changes before closing this browser.');
}

function announce(message) {
  $('message').textContent = message;
}

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function commit(next, message) {
  records = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify({ version: 1, records }));
    announce(message);
  } catch {
    announce(message + ' Browser storage is unavailable. Back up your changes before closing.');
  }
  render();
}

function renderRow(record, now) {
  const row = element('article', '', 'row');
  const identity = element('div');
  identity.append(element('strong', record.title), element('small', record.organization + ' · ' + record.kind));
  if (record.source) {
    const source = element('a', 'Source');
    source.href = record.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    identity.append(source);
  }
  const due = element('div');
  due.append(element('strong', record.deadline ? displayDate.format(new Date(record.deadline)) : 'No deadline'));
  if (record.next) due.append(element('small', record.next));
  const state = deadlineState(record, now);
  const stateCell = element('div');
  stateCell.append(element('span', state, 'badge ' + state.split(' ')[0]));
  if (record.status !== state) stateCell.append(element('small', record.status));
  const edit = element('button', 'Edit');
  edit.type = 'button';
  edit.setAttribute('aria-label', 'Edit ' + record.title);
  edit.addEventListener('click', () => openEditor(record));
  row.append(identity, due, stateCell, edit);
  return row;
}

function render() {
  const now = Date.now();
  const totals = summary(records, now);
  const metrics = Object.entries({ Active: totals.active, 'Due within 7 days': totals.soon,
    Overdue: totals.overdue, Submitted: totals.submitted });
  $('metrics').replaceChildren(...metrics.map(([label, value]) => {
    const tile = element('div', label, 'stat');
    tile.append(element('strong', String(value)));
    return tile;
  }));
  const term = $('search').value.trim().toLowerCase();
  const shown = sortByDeadline(records).filter(record =>
    (!$('kind').value || $('kind').value === record.kind) &&
    (!$('status').value || $('status').value === record.status) &&
    [record.title, record.organization, record.next].some(value => value.toLowerCase().includes(term)));
  $('count').textContent = shown.length + ' of ' + records.length + ' records';
  $('sample-note').hidden = !records.some(record => record.sample);
  $('records').replaceChildren(...(shown.length ? shown.map(record => renderRow(record, now)) :
    [element('p', 'No applications match this view.', 'empty')]));
}

function localInputValue(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function openEditor(record = null) {
  form.reset();
  editingId = record?.id ?? null;
  $('error').textContent = '';
  $('editor-title').textContent = record ? 'Edit application' : 'Add application';
  $('remove').hidden = !record;
  if (record) {
    for (const name of ['title', 'organization', 'kind', 'status', 'source', 'next']) input(name).value = record[name];
    input('deadline').value = localInputValue(record.deadline);
  }
  editor.showModal();
  input('title').focus();
}

function download(name, type, contents) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

for (const [selector, choices] of [['kind', KINDS], ['status', STATUSES]]) {
  for (const choice of choices) {
    $(selector).append(element('option', choice));
    input(selector).append(element('option', choice));
  }
  $(selector).addEventListener('change', render);
}

$('clock').textContent = 'Deadline times shown in ' + timeZone;
$('form-tz').textContent = timeZone;
$('search').addEventListener('input', render);
$('new').addEventListener('click', () => openEditor());
$('close').addEventListener('click', () => editor.close());
$('remove').addEventListener('click', () => {
  if (!editingId || !window.confirm('Delete this application?')) return;
  commit(records.filter(record => record.id !== editingId), 'Application deleted.');
  editor.close();
});
$('clear-samples').addEventListener('click', () => commit(records.filter(record => !record.sample), 'Sample records removed.'));
form.addEventListener('submit', event => {
  event.preventDefault();
  $('error').textContent = '';
  try {
    const values = Object.fromEntries(new FormData(form));
    const previous = records.find(record => record.id === editingId);
    if (!previous && records.length >= 1000) throw new Error('The maximum is 1,000 applications.');
    let deadline = '';
    if (values.deadline) {
      deadline = values.deadline === localInputValue(previous?.deadline) ? previous.deadline :
        new Date(values.deadline).toISOString();
      if (localInputValue(deadline) !== values.deadline) throw new Error('This local time does not exist. Choose another time.');
    }
    const id = editingId ?? crypto.randomUUID();
    const updated = validateRecord({ ...values, deadline, id, sample: previous?.sample });
    commit(previous ? records.map(record => record.id === id ? updated : record) : [...records, updated], 'Application saved.');
    editor.close();
  } catch (error) {
    $('error').textContent = error.message;
  }
});
const realRecords = () => records.filter(record => !record.sample);
$('calendar').addEventListener('click', () => {
  const dated = realRecords().filter(record => record.deadline && STATUSES.indexOf(record.status) < 2);
  if (!dated.length) { announce('Add an active application with a deadline to export a calendar.'); return; }
  download('application-deadlines.ics', 'text/calendar;charset=utf-8', calendarFor(dated));
  announce('Calendar downloaded. Import it in your calendar app.');
});
$('export').addEventListener('click', () => {
  download('deadline-desk-backup.json', 'application/json', JSON.stringify({ version: 1, records: realRecords() }, null, 2));
  announce('Backup downloaded.');
});
$('import').addEventListener('click', () => $('backup').click());
$('backup').addEventListener('change', async event => {
  const [file] = event.target.files;
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 1_000_000) throw new Error('Backup exceeds the 1 MB limit.');
    const imported = parseBackup(await file.text());
    if (!window.confirm('Replace this board with ' + imported.length + ' records from the backup?')) return;
    commit(imported, 'Backup imported.');
  } catch (error) {
    announce('Could not import backup. ' + error.message);
  }
});
render();
setInterval(render, 60_000);
