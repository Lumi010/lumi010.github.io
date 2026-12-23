import { get, form, metrics, bars, download } from "../ui.js";
import { match } from "./model.js";
const run = form(() => {
  const report = match(get("rules").value, get("courses").value);
  const missing = report.reduce((sum, r) => sum + r.missing, 0) / 100;
  metrics({
    "Subjects met":
      report.filter((r) => !r.missing).length + " / " + report.length,
    "Credits short": missing,
  });
  bars(
    report.map((r) => [
      r.name + " " + r.completed / 100 + "/" + r.min / 100,
      Math.min(100, (r.completed * 100) / r.min),
    ]),
  );
  const text = report
    .map(
      (r) =>
        r.name +
        " • " +
        r.missing / 100 +
        " short • " +
        (r.codes.join(", ") || "no courses"),
    )
    .join("\n");
  get("summary").style.whiteSpace = "pre-line";
  get("summary").textContent = text;
  get("save").disabled = false;
  get("save").onclick = () =>
    download(
      "credit-report.txt",
      new Blob([
        report
          .map(
            (r) =>
              r.name +
              " – " +
              r.completed / 100 +
              " of " +
              r.min / 100 +
              " required credits. Remaining: " +
              r.missing / 100 +
              "\nEvidence: " +
              r.codes.join(", "),
          )
          .join("\n\n"),
      ]),
    );
});
get("settings").oninput = () => {
  get("save").disabled = true;
  get("summary").textContent = "Recheck after editing.";
};
run();
