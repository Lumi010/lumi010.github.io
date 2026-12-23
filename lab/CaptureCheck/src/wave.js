const ascii = (view, offset, length) => Array.from({ length }, (_, i) =>
  String.fromCharCode(view.getUint8(offset + i))).join('');

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function parseWave(buffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 12 || ascii(view, 0, 4) !== 'RIFF' || ascii(view, 8, 4) !== 'WAVE') {
    throw new Error('Use a RIFF/WAVE file.');
  }
  const end = view.getUint32(4, true) + 8;
  if (end > view.byteLength || end < 12) throw new Error('The WAV file is truncated.');
  let format;
  let data;
  for (let offset = 12; offset < end;) {
    if (offset + 8 > end) throw new Error('The WAV chunk header is truncated.');
    const kind = ascii(view, offset, 4);
    const size = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const next = start + size + (size % 2);
    if (next > end) throw new Error('The WAV chunk is truncated.');
    if (kind === 'fmt ' && !format) {
      if (size < 16) throw new Error('Invalid WAV format header.');
      format = {
        encoding: view.getUint16(start, true), channels: view.getUint16(start + 2, true),
        sampleRate: view.getUint32(start + 4, true), block: view.getUint16(start + 12, true),
        bits: view.getUint16(start + 14, true)
      };
    }
    if (kind === 'data' && !data) data = { start, size };
    offset = next;
  }
  if (!format || !data) throw new Error('Missing WAV audio data or format.');
  const { encoding, channels, sampleRate, block, bits } = format;
  if (!(encoding === 1 && [16, 24, 32].includes(bits)) && !(encoding === 3 && bits === 32)) {
    throw new Error('Supported formats are 16/24/32-bit PCM and 32-bit float WAV.');
  }
  const bytes = bits / 8;
  if (channels < 1 || channels > 8 || sampleRate < 1000 || sampleRate > 384000 ||
      block !== channels * bytes || !data.size || data.size % block !== 0) {
    throw new Error('Invalid channels, sample rate or frame size.');
  }
  const frames = data.size / block;

  function sample(frame, channel) {
    const offset = data.start + frame * block + channel * bytes;
    if (encoding === 3) return view.getFloat32(offset, true);
    if (bits === 16) return view.getInt16(offset, true) / 32768;
    if (bits === 32) return view.getInt32(offset, true) / 2147483648;
    const signed = (view.getUint8(offset) | view.getUint8(offset + 1) << 8 | view.getInt8(offset + 2) << 16);
    return signed / 8388608;
  }
  return { channels, sampleRate, frames, bits, sample };
}

const dbfs = level => level > 0 ? 20 * Math.log10(level) : -Infinity;

export const DEFAULT_RULES = {
  minSeconds: 2, maxSeconds: 90, minRate: 16000, mono: true, maxClipped: 0.1,
  silenceFloor: -45, maxLowLevel: 45
};

export function analyzeWave(buffer, floor = DEFAULT_RULES.silenceFloor) {
  if (!Number.isFinite(floor) || floor < -100 || floor > -1) throw new Error('Enter a low-level threshold from -100 to -1 dBFS.');
  const { channels, sampleRate, frames, bits, sample } = parseWave(buffer);
  let squares = 0;
  let windowSquares = 0;
  let windowFrames = 0;
  let quietFrames = 0;
  let clipped = 0;
  let peak = 0;
  const binCount = Math.min(320, frames);
  const waveform = new Float32Array(binCount);
  const windowSize = Math.max(1, Math.round(sampleRate * 0.05));
  const floorAmplitude = 10 ** (floor / 20);

  for (let frame = 0; frame < frames; frame++) {
    let framePeak = 0;
    for (let channel = 0; channel < channels; channel++) {
      const value = Math.abs(sample(frame, channel));
      if (!Number.isFinite(value)) throw new Error('The WAV contains an invalid floating-point sample.');
      if (value >= 0.999) clipped++;
      framePeak = Math.max(framePeak, value);
      squares += value * value;
      windowSquares += value * value;
    }
    peak = Math.max(peak, framePeak);
    const bin = Math.floor(frame * binCount / frames);
    waveform[bin] = Math.max(waveform[bin], framePeak);
    windowFrames++;
    if (windowFrames === windowSize || frame === frames - 1) {
      if (Math.sqrt(windowSquares / (windowFrames * channels)) < floorAmplitude) quietFrames += windowFrames;
      windowFrames = 0;
      windowSquares = 0;
    }
  }
  const sampleCount = frames * channels;
  return {
    channels, sampleRate, duration: frames / sampleRate, bits, waveform,
    peak: dbfs(peak), rms: dbfs(Math.sqrt(squares / sampleCount)),
    clippedPercent: 100 * clipped / sampleCount, lowLevelPercent: 100 * quietFrames / frames
  };
}

export function reviewWave(report, rules) {
  const flags = [];
  if (report.duration < rules.minSeconds || report.duration > rules.maxSeconds) flags.push('Duration outside range');
  if (report.sampleRate < rules.minRate) flags.push('Sample rate below minimum');
  if (rules.mono && report.channels !== 1) flags.push('Expected mono');
  if (report.clippedPercent > rules.maxClipped) flags.push('Possible clipping');
  if (report.lowLevelPercent > rules.maxLowLevel) flags.push('Too much low level audio');
  return flags;
}

export function makeDemo(name) {
  const rate = 24000;
  const frames = 3 * rate;
  const buffer = new ArrayBuffer(44 + frames * 2);
  const view = new DataView(buffer);
  const write = (offset, label) => Array.from(label).forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  write(0, 'RIFF'); view.setUint32(4, 36 + frames * 2, true); write(8, 'WAVE');
  write(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true);
  view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, frames * 2, true);
  for (let i = 0; i < frames; i++) {
    const t = i / rate;
    const sound = Math.sin(2 * Math.PI * 235 * t) * (0.53 + 0.46 * Math.sin(t * 9));
    let value = 0.54 * sound;
    if (name === 'clipped') value = Math.max(-1, Math.min(1, sound * 4));
    if (name === 'quiet' && t > 0.65) value = 0;
    view.setInt16(44 + i * 2, Math.round(value * 32767), true);
  }
  return buffer;
}
