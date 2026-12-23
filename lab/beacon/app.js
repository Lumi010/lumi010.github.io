import { form, get } from "../ui.js";
const examples = {
  deadline: [
    "Example • University application due tomorrow. Your private instance checks every minute and alerts you at 24 hours, one hour and the deadline.",
    "https://github.com/Lumi010/lumi010.github.io/tree/main/beacon",
  ],
  hec: [
    "HEC • Stipendium Hungaricum programme. Check the official call for the current cycle.",
    "https://www.hec.gov.pk/english/scholarshipsgrants/lao/pages/default.aspx",
  ],
  quote: [
    "OGDC • PKR 277.09 (+0.31%) • Sample snapshot",
    "https://dps.psx.com.pk/company/OGDC",
  ],
  trends: [
    "Search interest in Pakistan • full moon supermoon",
    "https://trends.google.com/trending?geo=PK",
  ],
  epic: [
    "Fortune Seller • Epic Games giveaway via GamerPower. Check availability.",
    "https://store.epicgames.com/en-US/free-games",
  ],
  steam: [
    "Red Dead Redemption 2 • 75% off in the example snapshot",
    "https://store.steampowered.com/search/?specials=1",
  ],
};
const run = form(() => {
  const key = get("view").value;
  get("command").textContent =
    key === "deadline"
      ? "/deadline list"
      : "/beacon view:" + key + (key === "quote" ? " ticker:OGDC" : "");
  const [message, url] = examples[key];
  get("reply").textContent = message;
  get("link").href = url;
});
get("view").onchange = run;
run();
