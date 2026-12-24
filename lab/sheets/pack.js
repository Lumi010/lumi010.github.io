export function pack(pageW, pageH, w, h, margin, gap) {
  const width = pageW - 2 * margin,
    height = pageH - 2 * margin;
  if (
    ![pageW, pageH, w, h, margin, gap].every(Number.isSafeInteger) ||
    Math.min(w, h, width, height) <= 0 ||
    gap < 0 ||
    margin < 0
  )
    throw Error("Invalid dimensions");
  let best = [];
  for (const swap of [false, true]) {
    const across = swap ? height : width;
    const down = swap ? width : height;
    const count = (space, size) => Math.floor((space + gap) / (size + gap));
    const first = count(across, w),
      second = count(across, h);
    for (let a = 0; a <= count(down, h); a++) {
      const b = count(down - a * (h + gap), w);
      if (first * a + second * b <= best.length) continue;
      const result = [];
      let y = margin;
      for (let row = 0; row < a + b; row++) {
        const cw = row < a ? w : h,
          ch = row < a ? h : w;
        for (let col = 0; col < count(across, cw); col++) {
          const x = margin + col * (cw + gap);
          result.push(
            swap
              ? { x: y, y: x, width: ch, height: cw }
              : { x, y, width: cw, height: ch },
          );
        }
        y += ch + gap;
      }
      best = result;
    }
  }
  return best;
}
