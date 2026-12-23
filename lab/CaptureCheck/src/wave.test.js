import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeWave, DEFAULT_RULES, makeDemo, parseWave, reviewWave } from './wave.js';

test('known waveforms separate clean audio, clipping and low-level audio', () => {
  const clean = analyzeWave(makeDemo('clean'));
  assert.equal(clean.sampleRate, 24000);
  assert.equal(clean.duration, 3);
  assert.equal(clean.channels, 1);
  assert.deepEqual(reviewWave(clean, DEFAULT_RULES), []);
  assert.deepEqual(reviewWave(analyzeWave(makeDemo('clipped')), DEFAULT_RULES), ['Possible clipping']);
  assert.deepEqual(reviewWave(analyzeWave(makeDemo('quiet')), DEFAULT_RULES), ['Too much low level audio']);
});

test('a broken file fails clearly instead of producing a false report', () => {
  assert.throws(() => analyzeWave(new ArrayBuffer(8)), /RIFF/);
  assert.throws(() => parseWave(makeDemo('clean').slice(0, 500)), /truncated/);
  const data = makeDemo('clean');
  new DataView(data).setUint16(20, 7, true);
  assert.throws(() => parseWave(data), /Supported formats/);
});

test('stricter rules flag format and duration after the same analysis', () => {
  const report = analyzeWave(makeDemo('clean'));
  const strict = { ...DEFAULT_RULES, minSeconds: 4, minRate: 48000 };
  assert.deepEqual(reviewWave(report, strict), ['Duration outside range', 'Sample rate below minimum']);
});
