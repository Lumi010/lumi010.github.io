// Fingerprint small slices so reopening long recordings does not read gigabytes.
export async function fingerprint(file) {
  const size = 65536,
    middle = Math.floor(file.size / 2);
  const parts = [
    file.slice(0, size),
    file.slice(middle, middle + size),
    file.slice(-size),
  ];
  const hash = await crypto.subtle.digest(
    "SHA-256",
    await new Blob(parts).arrayBuffer(),
  );
  return (
    file.size +
    "-" +
    Array.from(new Uint8Array(hash), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("")
  );
}
export function download(name, data, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function archive(source, duration, rows) {
  return JSON.stringify({ version: 1, source, duration, rows }, null, 2);
}
export const cacheKey = (key) => "frame-ledger.v1." + key;
