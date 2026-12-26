# Session Lens

[Open the demo](https://lumi010.github.io/lab/market/) · [Portfolio](https://lumi010.github.io/)

Upload a daily price CSV and inspect closing prices, volume and the largest drawdown. Explore PSX closing prices, volume and drawdowns. Use the arrow keys on the session slider to inspect each date. The fictional sample demonstrates a drop from 108 to 90. Upload your own CSV to explore actual sessions. Session Lens does not fetch live quotes.

![Session Lens in the browser](demo.jpg)



## Run locally

Serve this directory with `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. Run `node --test` with Node 24 for automated checks.
