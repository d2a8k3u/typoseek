# typoseek

## 1.1.2

### Patch Changes

- One-shot `search` with `infix: false` no longer builds the infix lookup, which it never reads. On 10,000 strings of three to five words a call takes about 29 ms instead of 52 ms, with the same results.

## 1.1.1

### Patch Changes

- The npm page shows a description and keywords, and the README shows results on 1,000 records and when another library fits better. The code is unchanged.

## 1.1.0

### Minor Changes

- `typoseek/serialize` exports `TyposeekError`, `isTyposeekError` and `ErrorCode`, so code that only loads snapshots can check what `loadIndex` throws without importing `typoseek`.

### Patch Changes

- An `equals` or `range` filter stops reading values at its key once one matches, and `sortBy` reads only the first value. On 100,000 records whose key holds a 100 item array, a query that matches every record takes about 32 ms instead of 160 ms with an `equals` filter that matches the first element, and the same with `sortBy` on that key. A `range` filter on a number saves about 1 ms on such a query.

## 1.0.1

### Patch Changes

- Searching a large index takes about half the time and the index holds about 30% less heap, with the same results in the same order. On the 100,000 record benchmark, search p50 drops from 11.9 ms to 5.9 ms, p95 from 29.9 ms to 12.4 ms, build time from 891 ms to 658 ms and retained heap from 118.5 MB to 82.2 MB. `update` and `remove` cost more on large indexes: about 46 µs and 26 µs per call at 100,000 records, up from 20 µs and 9 µs.

## 1.0.0

### Major Changes

- `SerializedIndex` is no longer generic and shows only `format` and `version`. Replace `SerializedIndex<T>` with `SerializedIndex`, and pass a snapshot to `loadIndex` instead of reading its other fields, which are not part of the API.

### Patch Changes

- `addAllAsync` checks its time budget while it commits records too, so a commit slice no longer blocks the page much longer than a preparation slice. On 100,000 records the longest commit slice drops from about 40 ms to 15 ms, and the whole run takes about 20% longer.
- `loadIndex` rejects a snapshot whose token stream header has a hole or whose limits hold `undefined`, with `INVALID_SERIALIZED_INDEX`. `toJSON` never writes either, so only hand-built or modified snapshots are affected.
- Every export carries TSDoc, so editors show defaults, units, thrown error codes and links to the docs on hover.
- `docs/versioning.md` lists what a major, minor and patch release may change, including the ranking order, error codes, the snapshot format and supported Node versions.

## 0.2.0

### Minor Changes

- Option objects, nested ones included, throw `INVALID_OPTION` on a key they do not take, so a misspelled option such as `limits: { maxQueryLen: 5 }` no longer passes silently. Fix or remove such keys before upgrading. `loadIndex` applies the same rule to the `keys` entries of a snapshot.

## 0.1.1

### Patch Changes

- The README compares typoseek with other libraries, shows a banner and links the reference in `docs/` on GitHub.

## 0.1.0

### Minor Changes

- First release: typo-tolerant word, prefix and infix search over strings and objects through `createIndex` and the one-shot `search`, index snapshots through `loadIndex` in `typoseek/serialize`, and `Intl.Segmenter` word splitting through `createSegmenterTokenizer` in `typoseek/segmenter`.
