# Retry Storm

[Open the demo](https://lumi010.github.io/lab/retries/) · [Portfolio](https://lumi010.github.io/)

What happens when thousands of clients reconnect at the same time? Keep the seed fixed and change server capacity to compare retry behaviour.

![Retry Storm in the browser](demo.jpg)



## Run locally

Serve this directory with `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. Run `node --test` with Node 24 for automated checks.
