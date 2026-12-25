# Muhammad Momin

[Portfolio](https://lumi010.github.io/) · [Independent drone navigation research](research/drone-navigation/) · [GridWorld](https://github.com/Lumi010/rl-gridworld) · [LoadShift](https://github.com/Lumi010/loadshift) · [Delivery Desk](https://github.com/Lumi010/delivery-desk)

![Portfolio homepage](assets/preview.jpg)

## Play Neon Split

[Race the rival](lab/neon/) and compare its choices before and after training. A blue pad earns two points. Hitting a barrier costs three.

![Race in progress](lab/neon/demo.jpg)

## Projects

| Demo | Experiment or tool | Repository |
| --- | --- | --- |
| [Frame Ledger](https://lumi010.github.io/lab/frame/) | Label video intervals and audit coverage. | [Code](https://github.com/Lumi010/frame-ledger) |
| [Tracefold](https://lumi010.github.io/lab/trace/) | Compare HAR recordings and set performance budgets. | [Code](https://github.com/Lumi010/tracefold) |
| [Packet Check](https://lumi010.github.io/lab/packet/) | Review an application folder and export a ZIP. | [Code](https://github.com/Lumi010/packet-check) |
| [Neon Split](https://lumi010.github.io/lab/neon/) | Race a learning rival through 32 gates. Give it 50 practice runs and try again. | [Code](https://github.com/Lumi010/neon-split) |
| [Session Lens](https://lumi010.github.io/lab/market/) | Load daily stock prices and check trading volume during the biggest drop. | [Code](https://github.com/Lumi010/session-lens) |
| [Route Lab](https://lumi010.github.io/lab/routes/) | Draw a map and see why three search methods take different paths. | [Code](https://github.com/Lumi010/route-lab) |
| [CPU Timeline](https://lumi010.github.io/lab/scheduler/) | See how long a short task waits behind a long one under three scheduling rules. | [Code](https://github.com/Lumi010/cpu-timeline) |
| [Credit Ledger](https://lumi010.github.io/lab/credits/) | Match courses to admission requirements without counting credits twice. | [Code](https://github.com/Lumi010/credit-ledger) |
| [Backup Clock](https://lumi010.github.io/lab/backup/) | Find out how long the lights and fans can stay on during a power cut. | [Code](https://github.com/Lumi010/backup-clock) |
| [Cache Bench](https://lumi010.github.io/lab/cache/) | Replay the same requests with three cache policies and compare hit rates. | [Code](https://github.com/Lumi010/cache-bench) |
| [Room Tone](https://lumi010.github.io/lab/mic/) | Test your microphone for background noise and clipping before recording. | [Code](https://github.com/Lumi010/room-tone) |
| [Gig Gauge](https://lumi010.github.io/lab/gig/) | See what a recording gig pays per hour after setup, fees and rejected clips. | [Code](https://github.com/Lumi010/gig-gauge) |
| [Upload Fit](https://lumi010.github.io/lab/fit/) | Shrink a photo to fit a form’s file limit without sending it to a server. | [Code](https://github.com/Lumi010/upload-fit) |
| [Focus Check](https://lumi010.github.io/lab/focus/) | Compare two photos of a document for blur and uneven lighting. | [Code](https://github.com/Lumi010/focus-check) |
| [Sheet Press](https://lumi010.github.io/lab/sheets/) | Fit more labels on a sheet of paper and save a print file. | [Code](https://github.com/Lumi010/sheet-press) |
| [Retry Storm](https://lumi010.github.io/lab/retries/) | What happens when thousands of clients reconnect at the same time? | [Code](https://github.com/Lumi010/retry-storm) |
| [Capture Check](https://lumi010.github.io/lab/CaptureCheck/) | Check a batch of WAV recordings against a client’s requirements. | [Code](https://github.com/Lumi010/capture-check) |
| [Deadline Desk](https://lumi010.github.io/lab/DeadlineDesk/) | Keep track of applications and add deadlines to your calendar. | [Code](https://github.com/Lumi010/deadline-desk) |

## Development

Each directory owns its calculations and interaction code. Shared browser controls live in lab/ui.js. The standalone repositories bundle their own copies of the shared files.

Use Node 24 and run `npm ci` followed by `npm test`. For browser checks install Chromium with `npx playwright-core install chromium` or set CHROME_PATH. Start `python -m http.server 8622 --bind 127.0.0.1` and run `npm run browser` from another terminal.
