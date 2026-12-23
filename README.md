# Muhammad Momin · Engineering portfolio

[Live site](https://lumi010.github.io/) · [Research](research/drone-navigation/) · [Discord bot setup](beacon/README.md)

The portfolio uses vanilla browser modules and a separate Node 24 Discord process. Serve the checkout over HTTP with `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000. Microphone access needs localhost or HTTPS.

- [Cache Bench](lab/cache/) compares three replacement policies on matched traces. [Methods and results](lab/cache/README.md).
- [Beacon](beacon/) delivers owner-only briefings from five public sources. Run `npm ci` followed by `npm run preview` for a live terminal sample.
- [Room Tone](lab/mic/) samples microphone levels locally. [Capture Check](lab/CaptureCheck/) reviews WAV batches.
- [Session Lens](lab/market/) analyzes daily price history. [Backup Clock](lab/backup/) estimates runtime for constant loads.
- [Gig Gauge](lab/gig/) estimates effective pay. [Upload Fit](lab/fit/) targets a byte cap. [Deadline Desk](lab/DeadlineDesk/) keeps application records in the browser.

Run `npm test` after installing dependencies. The tests use synthetic inputs and a memory database. Feed checks are separate and use the network. The public site contains no Discord token or account database.