export function plan(text, energy, hours) {
  const rows = text
    .trim()
    .split(/\r?\n/)
    .map((line, i) => {
      const fields = line.split(",").map((x) => x.trim());
      const [name, wattage, count] = fields;
      const watts = Number(wattage) * Number(count);
      if (
        fields.length !== 3 ||
        !name ||
        !(Number(wattage) > 0) ||
        !Number.isInteger(Number(count)) ||
        !Number.isFinite(watts) ||
        watts <= 0
      )
        throw Error(
          "Check line " +
            (i + 1) +
            ". Enter name, positive watts, whole count.",
        );
      return { name, watts };
    });
  const load = rows.reduce((sum, r) => sum + r.watts, 0);
  return {
    load,
    runtime: energy / load,
    cut: Math.max(0, load - energy / hours),
    rows: rows.sort((a, b) => b.watts - a.watts),
  };
}
