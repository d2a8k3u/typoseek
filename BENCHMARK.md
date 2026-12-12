# Benchmark

Search latency, build time, retained heap and async indexing slices of typoseek next to six fuzzy search libraries, all from one run of `npm run bench` on 2026-12-12. The raw numbers are in [`bench/results/2026-12-12T04-47-32.613Z.json`](bench/results/2026-12-12T04-47-32.613Z.json). That file names typoseek 1.0.1, because the run came before the version bump. The code it measured is the code of 1.1.0.

## Machine and versions

|                             |                                |
| --------------------------- | ------------------------------ |
| CPU                         | Apple M4 Pro, 14 logical cores |
| Memory                      | 48 GiB                         |
| OS                          | Darwin 27.3.0 (macOS), arm64   |
| Node                        | v24.20.0                       |
| typoseek                    | 1.1.0                          |
| MiniSearch                  | 7.2.0                          |
| Fuse (`fuse.js`)            | 7.5.0                          |
| Orama (`@orama/orama`)      | 3.1.18                         |
| FlexSearch                  | 0.8.212                        |
| fuzzysort                   | 4.0.2                          |
| uFuzzy (`@leeoniya/ufuzzy`) | 1.0.19                         |
| tinybench                   | 6.2.3                          |

## Dataset and queries

`bench/dataset.ts` generates the records from seed 20261110: a vocabulary of 50,000 words of 3 to 12 letters (10% with Czech diacritics), Zipf word frequencies (s = 1), and records of a 3 to 5 word title, a 5 to 7 word body and a one word tag. Each library indexes all three fields.

`bench/queries.ts` draws 200 queries of 2 or 3 words from the records. The last word is kept 40% of the time, gets one edit (insertion, deletion, substitution or adjacent transposition) 25%, two substitutions 20% (words of 8 or more letters), is cut to a prefix 10% and replaced by an inner substring of at least 3 letters 5%. Earlier words are kept, get one edit or two substitutions in the same 40:25:20 ratio.

Each library builds its index 3 times; build time and retained heap are the medians. Retained heap is `heapUsed` after minus before the build, both after `gc()` under `node --expose-gc`, with the index still referenced. Search latency comes from tinybench with one sample per query after 20 warmup queries; p50 and p95 are nearest-rank percentiles of the 200 samples.

## Search latency

| Library    | p95 ms, 10,000 records | p50 ms, 10,000 records | p95 ms, 100,000 records | p50 ms, 100,000 records |
| ---------- | ---------------------- | ---------------------- | ----------------------- | ----------------------- |
| typoseek   | 5.52                   | 2.61                   | 11.71                   | 5.55                    |
| MiniSearch | 2.08                   | 1.01                   | 26.49                   | 5.09                    |
| Fuse       | 146.79                 | 96.91                  | 1,516.63                | 994.22                  |
| Orama      | 55.69                  | 13.70                  | 5,062.39                | 58.41                   |
| FlexSearch | 0.23                   | 0.004                  | 3.27                    | 0.006                   |
| fuzzysort  | 4.08                   | 1.73                   | 59.08                   | 31.38                   |
| uFuzzy     | 7.05                   | 1.70                   | 66.34                   | 13.42                   |

The libraries do not match the same records, so read latency next to how many of the 200 queries returned at least one result:

| Library    | Queries with results, 10,000 records | Queries with results, 100,000 records |
| ---------- | ------------------------------------ | ------------------------------------- |
| typoseek   | 186                                  | 186                                   |
| MiniSearch | 173                                  | 165                                   |
| Fuse       | 189                                  | 188                                   |
| Orama      | 121                                  | 143                                   |
| FlexSearch | 50                                   | 51                                    |
| fuzzysort  | 48                                   | 53                                    |
| uFuzzy     | 90                                   | 91                                    |

## Build time and retained heap

| Library    | Build ms, 10,000 records | Heap MB, 10,000 records | Build ms, 100,000 records | Heap MB, 100,000 records |
| ---------- | ------------------------ | ----------------------- | ------------------------- | ------------------------ |
| typoseek   | 111                      | 23.2                    | 629                       | 82.2                     |
| MiniSearch | 62                       | 21.0                    | 824                       | 104.2                    |
| Fuse       | 37                       | 13.7                    | 343                       | 127.7                    |
| Orama      | 105                      | 37.8                    | 1,382                     | 243.3                    |
| FlexSearch | 175                      | 60.0                    | 1,989                     | 256.2                    |
| fuzzysort  | 0.04                     | 0.1                     | 0.16                      | 0.8                      |
| uFuzzy     | 3                        | 1.5                     | 27                        | 15.6                     |

At 100,000 records typoseek retains 82.2 MB of heap, plus 2.30 MB in array buffers (its record token streams, read from the first of the three builds, because this run measured the other two too low), which `heapUsed` does not count; the other libraries keep none. The median of the six other libraries is 116.0 MB, so typoseek meets its memory target, retained heap below that median, by 33.8 MB (29.1%).

## Async indexing

While `addAllAsync` indexes 100,000 records, a self-rescheduling `setTimeout(0)` probe records the gaps between its callbacks. A gap in which the index grew held a commit slice, one before the first commit a preparation slice. A second run is aborted once at least 50,000 records are committed; a gap in which the index shrank held a rollback slice.

| Slice       | Longest gap ms |
| ----------- | -------------- |
| Preparation | 29.0           |
| Commit      | 21.0           |
| Rollback    | 38.3           |

## Library settings

Each library runs with the settings closest to typoseek's defaults that it offers:

- typoseek: defaults, so all terms must match, 1 typo (optimal string alignment) from 4 and 2 typos from 8 code points, prefix and infix on the last term, diacritic folding, highlights, limit 20.
- MiniSearch: `combineWith: 'AND'`, fuzzy 1 edit (Levenshtein) from 4 and 2 edits from 8 letters, prefix on the last term, `processTerm` set to typoseek's `foldTerm`, first 20 results.
- Fuse: `useTokenSearch` with `tokenMatch: 'all'`, `threshold: 0.25` (1 error per 4 letters), `ignoreLocation`, `ignoreDiacritics`, limit 20.
- Orama: `threshold: 0` (all terms), `tolerance` per query set to the largest typo budget of its terms (1 from 4, 2 from 8 letters), default prefix matching, the default English tokenizer (it folds `é` but splits words at `á`, `ř` or `ž`, so `Králové` becomes `kr` and `love`), limit 20.
- FlexSearch: a `Document` over one field joining title, body and tag, because FlexSearch matches all query terms within one field; `tokenize: 'forward'` (prefix), encoder `LatinBalance` (diacritic and phonetic normalization, no edit distance), limit 20.
- fuzzysort: a snapshot of the three keys, subsequence matching per space-separated term (no edit distance), default threshold, limit 20.
- uFuzzy: `intraMode` SingleError (1 insertion, substitution, transposition or deletion per term), terms in any order (up to 3 permuted), latinized haystack and needle, results ranked only when at most 1,000 records match (its default `infoThresh`), first 20 results.

## Run it

```bash
npm ci
npm run bench
```

The script builds `dist/`, prints these tables and writes a new JSON file to `bench/results/`. Latency depends on the machine; compare libraries within one run.
