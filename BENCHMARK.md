# Benchmark

Search latency, build time, retained heap and async indexing slices of typoseek next to six fuzzy search libraries, all from one run of `npm run bench` on 2026-12-05. The raw numbers are in [`bench/results/2026-12-05T10-58-53.333Z.json`](bench/results/2026-12-05T10-58-53.333Z.json).

## Machine and versions

|                             |                                |
| --------------------------- | ------------------------------ |
| CPU                         | Apple M4 Pro, 14 logical cores |
| Memory                      | 48 GiB                         |
| OS                          | Darwin 27.3.0 (macOS), arm64   |
| Node                        | v24.20.0                       |
| typoseek                    | 1.0.0                          |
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
| typoseek   | 6.03                   | 2.72                   | 12.40                   | 5.90                    |
| MiniSearch | 2.07                   | 1.03                   | 28.60                   | 5.19                    |
| Fuse       | 148.86                 | 98.67                  | 1,523.82                | 1,003.64                |
| Orama      | 58.82                  | 14.62                  | 5,124.29                | 59.20                   |
| FlexSearch | 0.25                   | 0.005                  | 3.79                    | 0.007                   |
| fuzzysort  | 4.39                   | 1.93                   | 63.76                   | 33.16                   |
| uFuzzy     | 7.58                   | 1.80                   | 69.66                   | 15.52                   |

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
| typoseek   | 117                      | 23.2                    | 658                       | 82.2                     |
| MiniSearch | 64                       | 21.0                    | 895                       | 104.2                    |
| Fuse       | 36                       | 13.7                    | 360                       | 127.7                    |
| Orama      | 112                      | 37.8                    | 1,537                     | 243.2                    |
| FlexSearch | 185                      | 60.0                    | 2,152                     | 256.2                    |
| fuzzysort  | 0.03                     | 0.1                     | 0.15                      | 0.8                      |
| uFuzzy     | 3                        | 1.5                     | 29                        | 15.6                     |

At 100,000 records typoseek retains 82.2 MB of heap, plus 1.06 MB in array buffers (its record token streams), which `heapUsed` does not count; the other libraries keep none. The median of the six other libraries is 116.0 MB, so typoseek meets its memory target, retained heap below that median, by 33.8 MB (29.1%).

## Async indexing

While `addAllAsync` indexes 100,000 records, a self-rescheduling `setTimeout(0)` probe records the gaps between its callbacks. A gap in which the index grew held a commit slice, one before the first commit a preparation slice. A second run is aborted once at least 50,000 records are committed; a gap in which the index shrank held a rollback slice.

| Slice       | Longest gap ms |
| ----------- | -------------- |
| Preparation | 31.6           |
| Commit      | 22.0           |
| Rollback    | 41.3           |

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
