# Frame Ledger

[Open the video workbench](https://lumi010.github.io/lab/frame/)

Which part of a recording still needs a second look? Mark events, inspect unlabelled stretches, and turn a review session into a dataset or a subtitle track. The example uses my [sensor-guided drone simulation](https://github.com/Lumi010/hierarchical-drone-rl). Its labels and review flags are illustrative.

![Drone footage with interval lanes and review queue](demo.jpg)

## A first review

1. Press Replay next to Gap crossing. Slow playback to 0.25× to inspect the clearance.
2. Select Inspect first gap. Add an observation for the missing stretch. Coverage counts overlapping time only once.
3. Filter Pending to review unapproved entries. Editing any label returns it to pending. Approval is a local flag.
4. Open a gameplay clip or a QA recording. Press Space to play, I and O to set boundaries, and the arrow keys to step 100 ms. Use the numeric seconds fields for finer edits.
5. Save JSON to carry the work between browsers. Open the same video before importing. Use CSV for a spreadsheet or WebVTT for captions. All exports include pending rows.

## Data and trade-offs

- The model uses half-open integer millisecond intervals. A sorted sweep tracks the furthest end and its owner for gaps and conflicts. Timeline lanes reuse the first available slot. Assignment is quadratic in the worst case of entirely overlapping intervals. Each project supports up to 2,000 rows.
- The player uses browser seeking. Loop boundaries depend on playback timing and decoding. Use a frame editor when exact frame cuts are necessary.
- The video is read from a local object URL. Only labels and review data persist in local storage on this browser origin. A lookup key combines file size with SHA-256 over up to three 64 KiB samples. This is a convenience identifier. Files with identical samples and size can collide.
- Save a JSON backup before clearing site data or switching devices. Forget notes clears the annotation list for the active clip. Undo retains up to 50 edits in memory until switching clips. Notes in downloaded files remain on disk.
- CSV includes start_ms, end_ms, label, note and approved. Formula-like prefixes are guarded for spreadsheet use. JSON preserves the original text.

## Development

Serve this folder on localhost with `python -m http.server 8000 --bind 127.0.0.1`. Use a modern browser with Web Crypto. The sample requires MP4/H.264 playback. Run `node --test` with Node 22 or later.

The interval operations live in model.js. storage.js handles keys and downloads. app.js connects the player, editor, review queue and history.
