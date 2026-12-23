import { MAX_FILE_BYTES, DEFAULT_RULES, makeDemo, reviewWave } from './wave.js';

const $ = id => document.getElementById(id);
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
const maxFiles = 20;
let files = [];
let results = [];
let runId = 0;
let activeRules = { ...DEFAULT_RULES };
let playingUrl;

function node(tag, content, className) {
  const element = document.createElement(tag);
  if (content !== undefined) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function db(value) {
  return Number.isFinite(value) ? value.toFixed(1) + ' dBFS' : '−∞ dBFS';
}

function cleanPlayback() {
  if (playingUrl) URL.revokeObjectURL(playingUrl);
  playingUrl = undefined;
}

function waveform(values, label) {
  const canvas = node('canvas', undefined, 'wave');
  canvas.width = 640;
  canvas.height = 72;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Peak waveform of ' + label);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#a5bf74';
  const step = canvas.width / values.length;
  for (let i = 0; i < values.length; i++) {
    const amplitude = Math.max(1, Math.min(34, 34 * values[i]));
    ctx.fillRect(step * i, 36 - amplitude, Math.max(1, step - 1), amplitude * 2);
  }
  return canvas;
}

function makeRow(result, index) {
  const row = node('article', undefined, 'file');
  const heading = node('div', undefined, 'file-top');
  const flags = result.error ? [] : reviewWave(result.report, activeRules);
  const status = result.error ? 'Unreadable' : flags.length ? 'Review' : 'Passed';
  heading.append(node('h3', result.name), node('span', status, status === 'Passed' ? 'flag pass' : 'flag'));
  row.append(heading);
  if (result.error) {
    row.append(node('p', result.error));
    return row;
  }
  const info = result.report;
  row.append(node('p', [
    info.duration.toFixed(2) + ' s', info.sampleRate + ' Hz', info.channels + ' channel' + (info.channels === 1 ? '' : 's'),
    info.bits + '-bit', 'Peak ' + db(info.peak), 'RMS ' + db(info.rms),
    'Clipping ' + info.clippedPercent.toFixed(2) + '%', 'Low level ' + info.lowLevelPercent.toFixed(1) + '%'
  ].join(' · ')));
  if (flags.length) row.append(node('p', flags.join(' · ')));
  row.append(waveform(info.waveform, result.name));
  const listen = node('button', 'Listen');
  listen.type = 'button';
  listen.setAttribute('aria-label', 'Listen to ' + result.name);
  listen.addEventListener('click', () => {
    $('results').querySelector('audio')?.remove();
    cleanPlayback();
    const audio = document.createElement('audio');
    playingUrl = URL.createObjectURL(files[index]);
    audio.controls = true;
    audio.src = playingUrl;
    row.append(audio);
    audio.play().catch(() => { audio.focus(); });
  });
  row.append(listen);
  return row;
}

function render() {
  cleanPlayback();
  const readable = results.filter(result => !result.error);
  const passed = readable.filter(result => reviewWave(result.report, activeRules).length === 0).length;
  $('summary').replaceChildren(...(results.length ? [
    node('span', results.length + ' reviewed'), node('span', passed + ' passed'),
    node('span', (readable.length - passed) + ' flagged'), node('span', (results.length - readable.length) + ' unreadable')
  ] : []));
  $('results').replaceChildren(...results.map(makeRow));
  $('export').disabled = !results.length;
  $('reset').disabled = !files.length;
}

function loadBatch(batch, warning = '') {
  runId++;
  files = batch.slice(0, maxFiles);
  results = [];
  render();
  if (!files.length) {
    $('notice').textContent = warning || 'No batch loaded.';
    return;
  }
  $('notice').textContent = (warning ? warning + ' ' : '') + 'Analyzing ' + files.length + ' file(s)…';
  worker.postMessage({ files, runId, floor: activeRules.silenceFloor });
}

worker.addEventListener('message', ({ data }) => {
  if (data.runId !== runId) return;
  results = data.results;
  $('notice').textContent = 'Analysis complete.';
  render();
});
worker.addEventListener('error', () => {
  $('notice').textContent = 'The analysis worker stopped. Reload this page to try again.';
});

function acceptFiles(fileList) {
  const batch = Array.from(fileList);
  loadBatch(batch, batch.length > maxFiles ? 'The first 20 files were loaded.' : '');
}

$('rules').addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const next = Object.fromEntries(Object.keys(DEFAULT_RULES).map(key =>
    [key, key === 'mono' ? form.has(key) : Number(form.get(key))]));
  if (next.minSeconds > next.maxSeconds) {
    $('notice').textContent = 'Minimum duration must be at or below the maximum.';
    return;
  }
  activeRules = next;
  if (files.length) loadBatch(files);
  else $('notice').textContent = 'Rules applied.';
});

$('upload').addEventListener('change', event => {
  if (event.target.files.length) acceptFiles(event.target.files);
  event.target.value = '';
});
$('demo').addEventListener('click', () => loadBatch(['clean', 'clipped', 'quiet'].map(name =>
  new File([makeDemo(name)], 'demo-' + name + '.wav', { type: 'audio/wav' }))));
$('reset').addEventListener('click', () => loadBatch([]));

const drop = $('drop');
drop.addEventListener('dragover', event => { event.preventDefault(); drop.classList.add('hover'); });
drop.addEventListener('dragleave', () => drop.classList.remove('hover'));
drop.addEventListener('drop', event => {
  event.preventDefault();
  drop.classList.remove('hover');
  if (event.dataTransfer.files.length) acceptFiles(event.dataTransfer.files);
});

function csvCell(value) {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^\s*[=+\-@\t\r\n]/.test(value)) text = "'" + value;
  return '"' + text.replaceAll('"', '""') + '"';
}

$('export').addEventListener('click', () => {
  const lines = [['File', 'Status', 'Duration seconds', 'Sample rate Hz', 'Channels', 'Bits', 'Peak dBFS', 'RMS dBFS',
    'Possible clipping %', 'Low-level audio %', 'Low-level threshold dBFS', 'Findings']];
  for (const result of results) {
    if (result.error) {
      lines.push([result.name, 'Unreadable', '', '', '', '', '', '', '', '', activeRules.silenceFloor, result.error]);
      continue;
    }
    const info = result.report;
    const flags = reviewWave(info, activeRules);
    const finite = value => Number.isFinite(value) ? Number(value.toFixed(3)) : '';
    lines.push([result.name, flags.length ? 'Review' : 'Passed', finite(info.duration), info.sampleRate, info.channels,
      info.bits, finite(info.peak), finite(info.rms), finite(info.clippedPercent), finite(info.lowLevelPercent),
      activeRules.silenceFloor, flags.join(' | ')]);
  }
  const url = URL.createObjectURL(new Blob([lines.map(line => line.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'capture-check-report.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
drop.querySelector('p').title = 'Maximum file size: ' + MAX_FILE_BYTES / 1024 / 1024 + ' MB';
render();
