export function parse(text) {
  const names = new Set();
  const lines = text.trim().split(/\r?\n/);
  if (lines.length > 30) throw Error("Up to 30 jobs.");
  return lines.map((line, i) => {
    const fields = line.split(",").map((f) => f.trim());
    const [name, a, b] = fields;
    if (
      fields.length !== 3 ||
      !/^[a-zA-Z][a-zA-Z0-9 _-]{0,19}$/.test(name) ||
      names.has(name) ||
      !/^\d+$/.test(a) ||
      !/^\d+$/.test(b) ||
      Number(a) > 5000 ||
      Number(b) > 500 ||
      Number(b) < 1
    )
      throw Error(
        "Check job " +
          (i + 1) +
          ". Use a unique name, arrival 0–5000 and burst 1–500.",
      );
    names.add(name);
    return { name, arrival: Number(a), burst: Number(b), id: i };
  });
}
export function schedule(input, policy, quantum) {
  if (!Number.isInteger(quantum) || quantum < 1) throw Error("Invalid quantum");
  const jobs = input
    .map((j) => ({ ...j, left: j.burst }))
    .sort((a, b) => a.arrival - b.arrival);
  let time = 0,
    index = 0;
  const queue = [],
    segments = [];
  function admit() {
    while (index < jobs.length && jobs[index].arrival <= time)
      queue.push(jobs[index++]);
  }
  while (index < jobs.length || queue.length) {
    if (!queue.length) time = Math.max(time, jobs[index].arrival);
    admit();
    if (policy === "SJF")
      queue.sort(
        (a, b) => a.burst - b.burst || a.arrival - b.arrival || a.id - b.id,
      );
    const job = queue.shift();
    job.response ??= time - job.arrival;
    const duration = policy === "RR" ? Math.min(quantum, job.left) : job.left;
    segments.push({ start: time, duration, id: job.id });
    time += duration;
    job.left -= duration;
    admit();
    if (job.left) queue.push(job);
    else {
      job.turnaround = time - job.arrival;
      job.wait = job.turnaround - job.burst;
    }
  }
  return { jobs, segments, time };
}
