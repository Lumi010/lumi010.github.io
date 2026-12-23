function parse(text, length) {
  return text
    .trim()
    .split(/\r?\n/)
    .map((line, i) => {
      const fields = line.split(",").map((v) => v.trim());
      const credit = fields.pop();
      if (
        fields.length !== length - 1 ||
        fields.some((f) => !f) ||
        !/^\d+(\.\d{1,2})?$/.test(credit) ||
        Number(credit) <= 0 ||
        Number(credit) > 10000
      )
        throw Error(
          "Check row " +
            (i + 1) +
            " in the " +
            (length === 2 ? "requirements" : "course") +
            " list.",
        );
      return [...fields, Math.round(Number(credit) * 100)];
    });
}
export function match(rules, courses) {
  const subjects = new Map();
  for (const [name, min] of parse(rules, 2)) {
    if (subjects.has(name.toLowerCase()))
      throw Error("Repeated requirement: " + name);
    subjects.set(name.toLowerCase(), { name, min, completed: 0, codes: [] });
  }
  const seen = new Set();
  for (const [code, name, credits] of parse(courses, 3)) {
    const subject = subjects.get(name.toLowerCase());
    if (!subject) throw Error("Unknown category: " + name);
    if (seen.has(code.toLowerCase()))
      throw Error("Course counted twice: " + code);
    seen.add(code.toLowerCase());
    subject.completed += credits;
    subject.codes.push(code);
  }
  return [...subjects.values()].map((s) => ({
    ...s,
    missing: Math.max(0, s.min - s.completed),
  }));
}
