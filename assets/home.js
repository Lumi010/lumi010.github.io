const buttons = [...document.querySelectorAll("#filters button")];
const projects = [...document.querySelectorAll("#projects article")];
const query = document.querySelector("#query");
function filter() {
  const category = new URL(location.href).searchParams.get("category");
  const active =
    buttons.find((button) => button.textContent === category) ?? buttons[0];
  for (const button of buttons)
    button.setAttribute("aria-pressed", button === active);
  const term = query.value.trim().toLowerCase();
  for (const project of projects) {
    const matches =
      active === buttons[0] || project.dataset.category === category;
    project.hidden =
      !matches || !project.textContent.toLowerCase().includes(term);
  }
  document.querySelector("#empty").hidden = projects.some(
    (project) => !project.hidden,
  );
}
for (const button of buttons)
  button.onclick = () => {
    const url = new URL(location.href);
    if (button === buttons[0]) url.searchParams.delete("category");
    else url.searchParams.set("category", button.textContent);
    history.replaceState(null, "", url);
    filter();
  };
query.oninput = filter;
window.addEventListener("pageshow", filter);
filter();

const flight = document.querySelector("video");
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const link = flight.closest("a");
  for (const event of ["mouseenter", "focus"])
    link.addEventListener(event, () => flight.play().catch(() => {}));
  for (const event of ["mouseleave", "blur"])
    link.addEventListener(event, () => flight.pause());
}
