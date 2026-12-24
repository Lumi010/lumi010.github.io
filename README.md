# Muhammad Momin · Engineering portfolio

[Live site](https://lumi010.github.io/) · [Research](research/drone-navigation/) · [Discord bot setup](beacon/README.md)

The portfolio uses vanilla browser modules and a separate Node 24 Discord process. Serve the checkout over HTTP with `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000. Microphone access needs localhost or HTTPS.

- [Cache Bench](lab/cache/) compares three replacement policies on matched traces. [Methods and results](lab/cache/README.md).
- [Beacon](beacon/) delivers owner-only briefings from five public sources. Run `npm ci` followed by `npm run preview` for a live terminal sample.
- [Room Tone](lab/mic/) samples microphone levels locally. [Capture Check](lab/CaptureCheck/) reviews WAV batches.
- [Session Lens](lab/market/) analyzes daily price history. [Backup Clock](lab/backup/) estimates runtime for constant loads.
- [Gig Gauge](lab/gig/) estimates effective pay. [Upload Fit](lab/fit/) targets a byte cap. [Deadline Desk](lab/DeadlineDesk/) keeps application records in the browser.

Run `npm test` after installing dependencies. The tests use synthetic inputs and a memory database. Feed checks are separate and use the network. The public site contains no Discord token or account database.
## Additional interactive studies

- [Route Lab](lab/routes/) compares BFS, Dijkstra and A* on editable weighted maps. Use Copy map link to share a reproducible layout.
- [CPU Timeline](lab/scheduler/) simulates round robin, shortest job first and first come first served. The export reports per-job response, wait and turnaround.
- [Credit Ledger](lab/credits/) maps course codes to admissions subject requirements with duplicate detection and a local evidence report.
- [Retry Storm](lab/retries/) models clients reconnecting after an outage. Change capacity and seed to inspect retry traffic, pending requests and completion time.
- [Clip Log](lab/clips/) marks intervals in local video and exports an edit list with millisecond timestamps.
- [Sheet Press](lab/sheets/) enumerates mixed row orientations for printing artwork and exports a self-contained SVG at physical size.
- [Focus Check](lab/focus/) compares document photos by local contrast and exposure. White backgrounds, grain and framing can influence these measurements.

## Repeat the browser checks

Install Node 24, run `npm ci` and install the matching browser with `npx playwright-core install chromium`. Start `python -m http.server 8622 --bind 127.0.0.1` from this directory in another terminal. Then run `npm run browser`. To use another deployment, set BASE to its full address including the trailing slash. Chromium uses a simulated microphone. The checks use only the included public media fixtures.
