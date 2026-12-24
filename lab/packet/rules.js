export const MB = 1_000_000;

const headers = {
  PDF: [37, 80, 68, 70, 45],
  PNG: [137, 80, 78, 71, 13, 10, 26, 10],
  JPG: [255, 216, 255],
};

export async function fingerprint(file) {
  const bytes = await file.arrayBuffer();
  const header = new Uint8Array(bytes, 0, Math.min(8, bytes.byteLength));
  const format = Object.keys(headers).find(key =>
    headers[key].every((byte, i) => header[i] === byte));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return { format, hash: new Uint8Array(digest).join("-") };
}

export function issue(row, rows) {
  const { name, file, info, limit, format } = row;
  if (!name.trim()) return "Name the document";
  if (!(limit >= 0.01 && limit <= 20)) return "Use 0.01–20 MB";
  if (!file) return "Missing";
  if (row.error) return row.error;
  if (file.size > Math.round(limit * MB)) return "Over by " + (file.size - Math.round(limit * MB)).toLocaleString() + " bytes";
  if (!info) return "Checking…";
  const extension = file.name.split(".").pop().toUpperCase().replace(/^JPEG$/, "JPG");
  if (info.format !== format || extension !== format) return "Check format and extension";
  const other = rows.findIndex(item => item !== row && item.info?.hash === info.hash);
  return other < 0 ? "" : "Duplicate of row " + (other + 1);
}

export function archiveName(row, index) {
  const stem = row.name.trim().replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 52);
  return String(index + 1).padStart(2, "0") + "-" + stem + "." + row.format.toLowerCase();
}