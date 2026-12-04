---
'typoseek': patch
---

`addAllAsync` checks its time budget while it commits records too, so a commit slice no longer blocks the page much longer than a preparation slice. On 100,000 records the longest commit slice drops from about 40 ms to 15 ms, and the whole run takes about 20% longer.
