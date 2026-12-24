export function inspect(rgba, w, h) {
  const gray = new Float32Array(w * h);
  const edges = new Float32Array(gray.length);
  let black = 0,
    white = 0;
  for (let i = 0; i < gray.length; i++) {
    const j = i * 4;
    gray[i] = rgba[j] * 0.2126 + rgba[j + 1] * 0.7152 + rgba[j + 2] * 0.0722;
    if (gray[i] < 8) black++;
    if (gray[i] >= 250) white++;
  }
  let mean = 0,
    m2 = 0,
    n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const value =
        gray[i - 1] + gray[i + 1] + gray[i - w] + gray[i + w] - 4 * gray[i];
      edges[i] = Math.abs(value);
      n++;
      const delta = value - mean;
      mean += delta / n;
      m2 += delta * (value - mean);
    }
  }
  return {
    gray,
    edges,
    detail: n ? m2 / n : 0,
    dark: (100 * black) / gray.length,
    bright: (100 * white) / gray.length,
  };
}
