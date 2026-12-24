# Cache Bench

[Open the demo](https://lumi010.github.io/lab/cache/) · [Portfolio](https://lumi010.github.io/)

Replay the same requests with three cache policies and compare hit rates. Change capacity to see how the working set behaves as it begins to fit in cache.

![Cache Bench in the browser](demo.jpg)

## Does recency help under every workload?

Reproduce the study with Node 24 from the repository root.

```
node lab/cache/study.js 2000 > reproduced.csv
```

[Results](results.csv) summarize 2,000 consecutive seeds per workload, 4,096 simulated requests per trace, three policies and six capacities. All policies start empty and receive exactly the same sequence within each comparison. The interactive demo uses 30 trials so the browser can rerun it quickly.

| Workload at 12 slots | LRU hits | FIFO hits | Clock hits | Paired LRU − FIFO |
| --- | ---: | ---: | ---: | ---: |
| Hot working set | 82.57% | 71.76% | 78.36% | +10.81 pp |
| Mixed | 41.40% | 36.47% | 39.42% | +4.93 pp |
| Uniform | 9.37% | 9.37% | 9.38% | +0.00056 pp |
| Sequential | 0% | 0% | 0% | 0 pp |

The hot set repeatedly touches eight pages. LRU refreshes their position on a hit while FIFO keeps their original arrival order. With independent uniform draws every resident page has the same probability of being referenced next. The gap almost vanishes. Sequential scans over 128 pages evict entries before reuse for every tested capacity.

## Method and limits

The seeded generator uses a 32-bit linear congruential recurrence. Uniform draws choose from 128 pages, hot draws choose from pages 0–7 with probability 0.85 and from the full range otherwise. Mixed traces alternate scan and hot phases of 256 requests each. The sequential case is deterministic across seeds. Clock grants a second chance using one reference bit, set on insertion and on each hit.

For each seed subtract the FIFO hit percentage from LRU. The standard error is the sample standard deviation of those differences divided by the square root of the seed count. The interactive interval uses a two-sided t critical value of 2.045 for 29 degrees of freedom. Treat uncertainty as descriptive of these synthetic draws. The simulator omits hardware latency, writes, and policy maintenance costs. A deployment decision would require real access traces and measured overhead.


## Run locally

Serve this directory with `python -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. Run `node --test` with Node 24 for automated checks.
