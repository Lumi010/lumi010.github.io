export function estimate({ minutes, extra, fee, pass, rate, target }) {
  const paidHours = (minutes / 60) * (1 - fee / 100) * (pass / 100);
  const workedHours = (minutes + extra) / 60;
  const net = rate * paidHours;
  return {
    net,
    effective: net / workedHours,
    required: Math.ceil(((target * workedHours) / paidHours) * 100) / 100,
  };
}
