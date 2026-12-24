export async function fitQuality(limit, encode) {
  let low = 45,
    high = 96,
    best;
  while (low <= high) {
    const quality = Math.floor((low + high) / 2);
    const blob = await encode(quality / 100);
    if (!blob) throw Error("Could not encode this image.");
    if (blob.size <= limit) {
      best = blob;
      low = quality + 1;
    } else high = quality - 1;
  }
  return best;
}
