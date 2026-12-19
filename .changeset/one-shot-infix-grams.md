---
'typoseek': patch
---

One-shot `search` with `infix: false` no longer builds the infix lookup, which it never reads. On 10,000 strings of three to five words a call takes about 29 ms instead of 52 ms, with the same results.
