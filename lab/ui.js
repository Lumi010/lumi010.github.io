export const get = (id) => document.getElementById(id);
export const number = (id) => Number(get(id).value);
export function metrics(entries) {
  get("metrics").replaceChildren(
    ...Object.entries(entries).map(([name, value]) => {
      const group = document.createElement("div");
      const label = document.createElement("small");
      label.textContent = name;
      const result = document.createElement("strong");
      result.textContent = value;
      group.append(label, result);
      return group;
    }),
  );
}
export function download(name, blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export function bars(rows) {
  get("chart").replaceChildren(
    ...rows.map(([key, value]) => {
      const row = document.createElement("div");
      row.className = "bar";
      const meter = document.createElement("meter");
      meter.max = 100;
      meter.value = value;
      row.append(key, meter, value.toFixed(1) + "%");
      return row;
    }),
  );
}
export function form(action) {
  const run = async (event) => {
    event?.preventDefault();
    get("status").textContent = "";
    try {
      await action();
    } catch (e) {
      get("status").textContent = e.message;
    }
  };
  get("settings").onsubmit = run;
  return run;
}
