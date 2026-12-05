---
'typoseek': patch
---

Searching a large index takes about half the time and the index holds about 30% less heap, with the same results in the same order. On the 100,000 record benchmark, search p50 drops from 11.9 ms to 5.9 ms, p95 from 29.9 ms to 12.4 ms, build time from 891 ms to 658 ms and retained heap from 118.5 MB to 82.2 MB. `update` and `remove` cost more on large indexes: about 46 µs and 26 µs per call at 100,000 records, up from 20 µs and 9 µs.
