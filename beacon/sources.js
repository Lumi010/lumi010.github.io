const hec =
  "https://www.hec.gov.pk/english/scholarshipsgrants/lao/pages/default.aspx";
const trends = "https://trends.google.com/trending/rss?geo=PK";
const epic =
  "https://www.gamerpower.com/api/giveaways?platform=epic-games-store&type=game";
const steam =
  "https://store.steampowered.com/api/featuredcategories?cc=pk&l=english";

async function read(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw Error("HTTP " + response.status);
  return response.text();
}

function clean(value) {
  return value
    .replace(/<[^>]*>|\u200b/g, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&#160;", " ")
    .replaceAll("&#58;", ":")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 155);
}

export function scholarships(html) {
  const programs = new Map();
  for (const [, href, body] of html.matchAll(
    /<a\b[^>]*?href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
  )) {
    const url = new URL(href, hec);
    const title = clean(body);
    if (
      url.origin === new URL(hec).origin &&
      /\/lao\//i.test(url.pathname) &&
      /scholarship|fellowship|stipendium/i.test(title) &&
      !/archive|inactive|closed/i.test(title)
    ) {
      programs.set(url.href, { title, url: url.href });
    }
  }
  if (!programs.size)
    throw Error("No programme links detected. Check HEC directly.");
  return [...programs.values()];
}

export function quote(html, symbol) {
  const price = html.match(/class="quote__close">(?:Rs\.)?\s*([\d,.]+)/)?.[1];
  const percent = html.match(/class="change__percent">([^<]+)/)?.[1];
  if (!price || !Number.isFinite(Number(price.replaceAll(",", ""))))
    throw Error("Quote unavailable");
  return {
    title: symbol + " · PKR " + price + " " + (percent?.trim() || ""),
    url: "https://dps.psx.com.pk/company/" + symbol,
  };
}

export function topics(xml) {
  return [...xml.matchAll(/<item>\s*<title>(.*?)<\/title>/gs)].map(
    ([, value]) => {
      const title = clean(value);
      return {
        title,
        url:
          "https://trends.google.com/trends/explore?geo=PK&q=" +
          encodeURIComponent(title),
      };
    },
  );
}

export const feeds = {
  hec: async () => scholarships(await read(hec)),
  trends: async () => topics(await read(trends)),
  epic: async () => {
    const data = JSON.parse(await read(epic));
    if (data.status === 0 || data.status === 404) return [];
    return data
      .filter((game) => game.status === "Active")
      .map((game) => ({
        title: clean(game.title) + " · ends " + game.end_date,
        url: "https://www.gamerpower.com/open/" + game.id,
      }));
  },
  steam: async () => {
    const { specials } = JSON.parse(await read(steam));
    return specials.items
      .filter((item) => item.discount_percent >= 50)
      .map((item) => ({
        title: clean(item.name) + " · " + item.discount_percent + "% off",
        url: "https://store.steampowered.com/app/" + item.id + "/",
      }));
  },
};

export async function stock(symbol) {
  if (!/^[A-Z0-9]{1,12}$/.test(symbol)) throw Error("Invalid ticker");
  return quote(await read("https://dps.psx.com.pk/company/" + symbol), symbol);
}

export async function collect(symbols) {
  const sources = new Map(Object.entries(feeds));
  for (const symbol of symbols)
    sources.set(symbol, async () => [await stock(symbol)]);
  return Promise.all(
    [...sources].map(async ([source, request]) => {
      try {
        return { source, items: await request() };
      } catch (error) {
        return { source, error: error.message, items: [] };
      }
    }),
  );
}
