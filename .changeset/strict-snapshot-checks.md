---
'typoseek': patch
---

`loadIndex` rejects a snapshot whose token stream header has a hole or whose limits hold `undefined`, with `INVALID_SERIALIZED_INDEX`. `toJSON` never writes either, so only hand-built or modified snapshots are affected.
