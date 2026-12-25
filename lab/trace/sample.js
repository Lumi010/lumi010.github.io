export function example(slow) {
  const entries = [];
  function add(path, start, time, mime, bytes, wait, status = 200) {
    const remaining = time - wait;
    entries.push({
      startedDateTime: new Date(1700000000000 + start).toISOString(),
      time,
      request: { method: "GET", url: "https://" + path },
      response: { status, bodySize: bytes, content: { mimeType: mime } },
      timings: {
        blocked: remaining * 0.06,
        dns: remaining * 0.04,
        connect: remaining * 0.18,
        send: remaining * 0.02,
        wait,
        receive: remaining * 0.7,
      },
    });
  }
  add("shop.example/catalog", 0, 218, "text/html", 18120, 147);
  add("cdn.example/layout.css", 180, 122, "text/css", 34132, 60);
  add(
    "cdn.example/store.js",
    186,
    slow ? 489 : 250,
    "application/javascript",
    slow ? 401209 : 199140,
    72,
  );
  add(
    "cdn.example/hero.webp",
    210,
    slow ? 1500 : 531,
    "image/webp",
    slow ? 1875420 : 301020,
    110,
  );
  add("cdn.example/text.woff2", 304, 181, "font/woff2", 70120, 49);
  add(
    "shop.example/api/products",
    slow ? 702 : 471,
    slow ? 1140 : 270,
    "application/json",
    85320,
    slow ? 1000 : 156,
  );
  add(
    "shop.example/api/offers",
    slow ? 708 : 480,
    372,
    "application/json",
    36752,
    287,
  );
  add(
    "shop.example/api/cart",
    slow ? 742 : 513,
    177,
    "application/json",
    1132,
    136,
  );
  if (slow)
    add(
      "shop.example/api/products?sort=new",
      784,
      1093,
      "application/json",
      85320,
      947,
    );
  for (let i = 0; i < 8; i++)
    add(
      "cdn.example/item-" + (i + 1) + ".webp",
      (slow ? 1850 : 755) + i * 53,
      187 + i * 36,
      "image/webp",
      50000 + i * 6890,
      90 + i * 8,
      slow && i === 3 ? 404 : 200,
    );
  return { log: { entries } };
}
