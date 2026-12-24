# Packet Check

[Try Packet Check](https://lumi010.github.io/lab/packet/) · [Portfolio](https://lumi010.github.io/)

I wanted to catch a simple mistake before submitting a university application. Two PDFs can have different filenames and still contain exactly the same document. Choose **Try sample documents** to see this happen with a CV and a motivation letter.

![Duplicate PDF and missing photograph in a sample application](demo.jpg)

## Using it

1. Edit the example checklist to match the portal. Set the expected file type and decimal MB limit per row.
2. Drop a file onto each row. Resolve warnings or remove unneeded rows.
3. Download the ZIP and review the numbered copies. Extract them if the portal takes individual files.

## How it works

- [rules.js](rules.js) reads file signatures, compares extensions and calculates SHA-256 digests with Web Crypto. The same digest in two rows flags both files.
- [app.js](app.js) owns the checklist. If an input changes during export, it discards the pending download. Files live in memory until cleared or the tab closes.
- [samples.js](samples.js) creates small fictional PDFs on demand.
- The ZIP writer uses a local copy of [fflate 0.8.2](https://github.com/101arrowz/fflate) under the [MIT license](fflate.LICENSE). Stored entries avoid recompressing images and PDFs.

The app checks signatures and sizes. It cannot confirm document authenticity, page completeness, readability or university acceptance. The checklist supports 30 rows, 20 MB per file and 60 MB total.

## Run locally

Serve the directory with `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. Web Crypto needs HTTPS or localhost. Run `node --test` with Node 24 for the file checks.
