# Tracefold

[Inspect the example shop](https://lumi010.github.io/lab/trace/)

A storefront starts loading its product list twice. Compare two synthetic HAR recordings and see which requests grew, which failed, and how much work ran in parallel.

![Tracefold network waterfall with timing phases and budgets](demo.jpg)

## Reproduce the investigation

1. Open Compare. The products endpoint rises from one call to two. The combined request time increases by 1,963 ms. The two calls overlap, so the increase in elapsed time is different.
2. Inspect the hero image in Waterfall. Most of its time goes to receiving the body. Compare this with the wait-heavy products requests.
3. Filter Failed only to isolate the missing image. Switch to Hosts to see peak concurrency.
4. For your own site, clear the Network panel in browser developer tools, reload and export a sanitized HAR. Open HAR loads the current recording. Load baseline adds a previous run. Use one page per file with consistent cache and network settings.

## Automation

With Node 22 or later, run `node budget.mjs capture.har limits.json`. Redirect stdout to a JSON artifact for CI. Customize the four thresholds in the browser and download Limits. Exit 0 means all pass, 1 means over budget or unknown, and 2 means malformed input or usage. Inspect skipped before accepting a partial recording.

| Key | Meaning |
| --- | --- |
| span | First request start to last end in ms, including idle gaps |
| p95 | Nearest-rank 95th percentile of request durations in ms |
| bytes | Sum of known response body sizes in bytes, excluding headers |
| errors | HTTP status 0 or at least 400 |

## Boundaries

The reader worker parses at most 50 MB and 30,000 entries. It keeps timed HTTP(S) rows and discards raw headers, bodies, credentials, queries and fragments. Paths, hosts and filenames remain visible locally and can contain private details. Never commit a HAR. The exported summary contains only aggregate numbers and budget states.

The shared analysis module sorts request events with ends before starts on ties. The sweep computes peak concurrency and union time in O(n log n). TLS falls inside connect. Phase widths are normalized if the recorded phases exceed total duration. Missing time appears as other. Comparisons group method, origin and path, so query-dependent resources can merge. Timing differences are diagnostic clues. HAR alone cannot establish a page’s rendering critical path.

Serve via `python -m http.server 8000 --bind 127.0.0.1`. Run `node --test`. No application dependencies.
