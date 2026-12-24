export const db = (power) => 10 * Math.log10(Math.max(power, 1e-10));
export function levels(samples) {
  const rms = (group) =>
    db(group.reduce((sum, s) => sum + s.power, 0) / group.length);
  const quiet = rms(samples.slice(0, 30)),
    speech = rms(samples.slice(30));
  const clipped = samples.filter((s) => s.peak >= 0.99).length;
  return { quiet, speech, clipped };
}
