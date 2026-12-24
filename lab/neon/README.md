# Neon Split

[Open the demo](https://lumi010.github.io/lab/neon/) · [Portfolio](https://lumi010.github.io/)

Race a learning rival through 32 gates. Give it 50 practice runs and try again. Train for 50 runs and replay the same course. Open the decision history to compare estimated returns with immediate rewards.

![Neon Split in the browser](demo.jpg)

## Why train a rival?

The agent needs to trade immediate rewards against its position at the next gate. Its state consists of three possible current lanes and six legal arrangements of one pad and one barrier. Each of the 18 states stores three action values. Moving beyond an edge keeps the car there.

Each episode lasts 32 gates. The update is Q(s,a) ← Q(s,a) + 0.16 [r + 0.8 max Q(s′,·) − Q(s,a)]. Terminal transitions use zero future value. The exploration probability starts at 0.85 and decays exponentially toward a floor of 0.07. Each training run reconstructs the same deterministic sequence from seed 86 up to the selected episode count. Only the custom count and best finish time persist in local storage.

## Evaluation

The greedy policy sees 64 held-out tracks from seed 93478, with random tie-breaking. Run `node --test lab/neon/agent.test.js` from the repo root. CSV export contains training episode rewards. The percentage in Rival lab measures pad contact across 2,048 evaluation gates.

| Training episodes | Pad hit rate | Barrier hit rate |
| --- | ---: | ---: |
| 0 | 33.8% | 33.1% |
| 15 | 74.9% | 0% |
| 250 | 82.3% | 0% |

The race uses automatic throttle. The agent chooses once per gate and spends full nitro automatically. A human can cross multiple lanes and time nitro manually. The two cars can overlap and never block each other. This is an arcade challenge. The evaluation tests the learned lane policy alone.


## Run locally

Serve this directory with `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. Run `node --test` with Node 24 for automated checks.
