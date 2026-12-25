export function validate(rows, duration) {
  if (!Array.isArray(rows) || rows.length > 2000)
    throw Error("Expected up to 2,000 intervals.");
  return rows
    .map(({ start, end, label, note, approved }, i) => {
      if (
        ![start, end].every(Number.isInteger) ||
        start < 0 ||
        start >= end ||
        end > duration ||
        typeof label !== "string" ||
        !label.trim() ||
        label.length > 48 ||
        typeof note !== "string" ||
        note.length > 500 ||
        typeof approved !== "boolean"
      )
        throw Error("Invalid time, label or review state at row " + (i + 1));
      return { start, end, label: label.trim(), note, approved };
    })
    .sort((a, b) => a.start - b.start);
}
export function audit(rows, duration) {
  const gaps = [],
    overlaps = new Set();
  let cursor = 0,
    owner;
  for (const r of rows) {
    if (r.start > cursor) gaps.push([cursor, r.start]);
    if (r.start < cursor) {
      overlaps.add(owner);
      overlaps.add(r);
    }
    if (r.end > cursor) {
      cursor = r.end;
      owner = r;
    }
  }
  if (cursor < duration) gaps.push([cursor, duration]);
  return {
    gaps,
    overlaps,
    coverage: 1 - gaps.reduce((sum, [a, b]) => sum + b - a, 0) / duration,
  };
}
export function timeline(rows) {
  const ends = [];
  return rows.map(({ start, end }) => {
    let lane = ends.findIndex((t) => t <= start);
    if (lane === -1) lane = ends.length;
    ends[lane] = end;
    return lane;
  });
}
export function csv(rows) {
  function cell(s) {
    return (
      '"' +
      (/^[\s]*[=+@-]|^[\t\r\n]/.test(s) ? "'" : "") +
      s.replaceAll('"', '""') +
      '"'
    );
  }
  return [
    "start_ms,end_ms,label,note,approved",
    ...rows.map((r) =>
      [r.start, r.end, cell(r.label), cell(r.note), r.approved].join(","),
    ),
  ].join("\r\n");
}
export function restore(data, key, duration) {
  if (data.version !== 1 || data.source !== key || data.duration !== duration)
    throw Error("This project belongs to different footage or version.");
  return validate(data.rows, duration);
}
function timestamp(ms) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    [
      Math.floor(ms / 3600000),
      Math.floor(ms / 60000) % 60,
      Math.floor(ms / 1000) % 60,
    ]
      .map(pad)
      .join(":") +
    "." +
    String(ms % 1000).padStart(3, "0")
  );
}
export function subtitles(rows) {
  function plain(s) {
    return s
      .replace(/\s+/g, " ")
      .trim()
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }
  return (
    "WEBVTT\n\n" +
    rows
      .map(
        ({ start, end, label, note }) =>
          timestamp(start) +
          " --> " +
          timestamp(end) +
          "\n" +
          plain(label) +
          (note.trim() ? "\n" + plain(note) : "") +
          "\n\n",
      )
      .join("")
  );
}
