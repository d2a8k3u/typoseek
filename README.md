# typoseek

![A search over 33 books: tolkein hobit finds The Hobbit by J. R. R. Tolkien despite two typos, meta finds The Metamorphosis by prefix, orwell -farm leaves out Animal Farm, and bronte finds Emily and Charlotte Brontë, with the matched words highlighted](https://raw.githubusercontent.com/d2a8k3u/typoseek/main/docs/images/banner.gif)

[![npm version](https://img.shields.io/npm/v/typoseek.svg)](https://www.npmjs.com/package/typoseek)
[![CI status](https://github.com/d2a8k3u/typoseek/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/d2a8k3u/typoseek/actions/workflows/ci.yml)
[![bundle size](https://deno.bundlejs.com/badge?q=typoseek)](https://bundlejs.com/?q=typoseek)
[![npm provenance](https://img.shields.io/badge/provenance-npm-blue.svg)](https://www.npmjs.com/package/typoseek)
[![license](https://img.shields.io/npm/l/typoseek.svg)](https://github.com/d2a8k3u/typoseek/blob/main/LICENSE)
[![coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fd2a8k3u.github.io%2Ftyposeek%2Fcoverage.json)](https://github.com/d2a8k3u/typoseek/actions/workflows/pages.yml)

Typo-tolerant search for arrays of strings and records in the browser or in Node, from a short list of options to 100,000 records. `barclona` finds `Barcelona`, `lodz` finds `Łódź`, and every hit comes with highlight ranges. The cost per query is [capped](https://github.com/d2a8k3u/typoseek/blob/main/docs/options.md#limits), and there are no runtime dependencies and no Node built-ins.

Try it in the [live demo](https://d2a8k3u.github.io/typoseek/).

- Typo tolerance by edit distance, prefix and infix matching on the last query term, diacritic folding.
- Weighted keys, filters, sorting, pagination, phrases and negation.
- An index you can add to, update and remove from, and save as a snapshot that a worker loads.
- Ships ESM and CommonJS with types. Needs Node 22 or newer when run on Node.

## Compared with other libraries

|                                                   | typoseek                              | MiniSearch                  | Fuse                        | Orama                          | fuzzysort        | uFuzzy                              |
| ------------------------------------------------- | ------------------------------------- | --------------------------- | --------------------------- | ------------------------------ | ---------------- | ----------------------------------- |
| Typos                                             | up to 2 edits per word, on by default | edit distance with `fuzzy`  | on by default (`threshold`) | edit distance with `tolerance` | no edit distance | 1 edit per word with `intraMode: 1` |
| Scans every record on each search                 | no                                    | no                          | yes                         | no                             | yes              | yes                                 |
| Highlight ranges                                  | yes                                   | no, matched terms per field | with `includeMatches`       | no                             | yes              | yes                                 |
| Diacritics folded                                 | by default                            | with a custom `processTerm` | with `ignoreDiacritics`     | one `language` per index       | by default       | with `uFuzzy.latinize()`            |
| Field weights                                     | yes                                   | `boost`                     | key `weight`                | `boost`                        | no               | no fields, plain strings            |
| Add, update, remove                               | yes                                   | yes                         | add and remove              | yes                            | no index         | no index                            |
| gzip size                                         | 14.1 kB                               | 5.88 kB                     | 9.63 kB                     | 25.3 kB                        | 8.46 kB          | 4.28 kB                             |
| Search p95, 1,000 records                         | 1.75 ms                               | 0.45 ms                     | 13.91 ms                    | 4.93 ms                        | 0.55 ms          | 3.53 ms                             |
| Search p95, 10,000 records                        | 5.92 ms                               | 1.90 ms                     | 144.83 ms                   | 55.73 ms                       | 4.11 ms          | 6.92 ms                             |
| Search p95, 100,000 records                       | 12.52 ms                              | 26.96 ms                    | 1,487.45 ms                 | 5,026.04 ms                    | 49.60 ms         | 64.63 ms                            |
| Queries with at least one hit, of 200, at 1,000   | 183                                   | 165                         | 185                         | 111                            | 44               | 93                                  |
| Queries with at least one hit, of 200, at 100,000 | 186                                   | 165                         | 188                         | 143                            | 53               | 91                                  |

Versions are MiniSearch 7.2.0, Fuse 7.5.0, Orama 3.1.18, fuzzysort 4.0.2 and uFuzzy 1.0.19. Sizes are from bundlejs on 2026-12-16. Timings and hit counts are from one run of `npm run bench` on an Apple M4 Pro, each library set as close to typoseek's defaults as it allows. At 1,000 and 10,000 records MiniSearch and fuzzysort answer faster, and typoseek is the second largest bundle. It also builds slower than the median of the other libraries, and at 1,000 and 10,000 records it holds more heap than that median. [BENCHMARK.md](https://github.com/d2a8k3u/typoseek/blob/main/BENCHMARK.md) has the machine, the dataset, build times, heap and how to rerun it.

Coming from Fuse, MiniSearch or match-sorter? [Migration](https://github.com/d2a8k3u/typoseek/blob/main/docs/migration.md) runs the same query through both libraries.

## When another library fits better

- Initials and scattered letters, such as `vsc` for `Visual Studio Code` in a file or command picker. typoseek matches words with typos, and the last query term also as a prefix or inside a word. It does not match scattered letters; fuzzysort does.
- The smallest bundle. uFuzzy and MiniSearch are less than half the size of typoseek.

## Install

```bash
npm install typoseek
```

The package has three entry points: `typoseek` (search and index), `typoseek/serialize` (`loadIndex`) and `typoseek/segmenter` (`createSegmenterTokenizer`).

## Quick start

One-shot search over an array. `refIndex` is the item's position in the array, `matches` holds the highlight ranges:

```ts
import { search } from 'typoseek';

const cities = ['Amsterdam', 'Barcelona', 'Copenhagen', 'Dublin'];

const { total, hits } = search(cities, 'barclona');

console.log(total);
for (const hit of hits) {
  console.log(hit.refIndex, hit.item, JSON.stringify(hit.matches));
}
```

```text
1
1 Barcelona [{"key":"","valueIndex":0,"ranges":[[0,9]]}]
```

`search` builds a new index on every call, which suits a short list. For a few hundred records or more searched on every keystroke, or records that change over time, build an index once. `createIndex` needs the record type as a type argument, so a misspelled key does not compile:

```ts
import { createIndex } from 'typoseek';

interface Book {
  id: number;
  title: string;
  author: string;
}

const index = createIndex<Book>({ idKey: 'id', keys: [{ path: 'title', weight: 2 }, 'author'] });

index.addAll([
  { id: 1, title: 'The Fellowship of the Ring', author: 'J. R. R. Tolkien' },
  { id: 2, title: 'The Hobbit', author: 'J. R. R. Tolkien' },
  { id: 3, title: 'Dune', author: 'Frank Herbert' },
]);

const { total, hits } = index.search('tolkein hobit');
console.log(total, hits.map((hit) => hit.id).join(','));
console.log(JSON.stringify(hits[0]?.matches));

index.update({ id: 3, title: 'Dune Messiah', author: 'Frank Herbert' });
index.remove(1);
console.log(index.size, index.has(1), index.search('messiah').total);
```

```text
1 2
[{"key":"title","valueIndex":0,"ranges":[[4,10]]},{"key":"author","valueIndex":0,"ranges":[[9,16]]}]
2 false 1
```

`search(items, query, { keys })` also takes an array of objects. Without `keys`, every item must be a string.

## Accents in any language

Terms are compared with case and diacritics folded, so a query typed without accents finds accented text, typos included. Letters that do not decompose, such as `ł`, `ø`, `ß` and `æ`, are mapped as well, and one index holds every language without a language setting. The ranges point into the original string:

```ts
import { search } from 'typoseek';

const places = ['Łódź', 'Tromsø', 'São Paulo', 'Hradec Králové'];

for (const query of ['lodz', 'tromso', 'sao paolo', 'kralove']) {
  const { hits } = search(places, query);
  console.log(query, JSON.stringify(hits.map((hit) => hit.item)), JSON.stringify(hits[0]?.matches[0]?.ranges));
}
```

```text
lodz ["Łódź"] [[0,4]]
tromso ["Tromsø"] [[0,6]]
sao paolo ["São Paulo"] [[0,3],[4,9]]
kralove ["Hradec Králové"] [[7,14]]
```

Japanese, Chinese, Thai and other languages written without spaces need the [segmenter tokenizer](https://github.com/d2a8k3u/typoseek/blob/main/docs/pipeline.md#segmenter).

## Documentation

- [Options](https://github.com/d2a8k3u/typoseek/blob/main/docs/options.md): index, search and load options, and the caps on queries.
- [Query syntax and ranking](https://github.com/d2a8k3u/typoseek/blob/main/docs/query-and-ranking.md): phrases, negation, prefix and infix rules, the ranking order and how terms are folded.
- [Errors](https://github.com/d2a8k3u/typoseek/blob/main/docs/errors.md): every error code and what a rejected call leaves in the index.
- [Indexed records and serialization](https://github.com/d2a8k3u/typoseek/blob/main/docs/serialization.md): snapshots, `loadIndex` and a worker recipe.
- [Segmenter and custom pipeline](https://github.com/d2a8k3u/typoseek/blob/main/docs/pipeline.md): `Intl.Segmenter` tokenizing and your own tokenizer, normalizer and stemmer.
- [Migration](https://github.com/d2a8k3u/typoseek/blob/main/docs/migration.md): from Fuse, MiniSearch and match-sorter.
- [API reference](https://github.com/d2a8k3u/typoseek/blob/main/docs/api.md): every export, by entry point.
- [Versioning](https://github.com/d2a8k3u/typoseek/blob/main/docs/versioning.md): what a major, minor and patch release may change.
- [Benchmark](https://github.com/d2a8k3u/typoseek/blob/main/BENCHMARK.md): every library, its settings and how to rerun it.
