# Versioning

typoseek follows [semantic versioning](https://semver.org/). The API is every export of `typoseek`, `typoseek/serialize` and `typoseek/segmenter` in the [API reference](api.md), and the behaviour these pages describe. Error messages are not part of it: match on `code`.

## Major releases

Only a major release can:

- remove or rename an export, an option or an error code, or change a type so that code that compiled no longer compiles;
- reject input that was accepted before, unless these pages already called it invalid;
- change the [ranking keys](query-and-ranking.md#ranking), their order, the original order that breaks ties, or the order `sortBy` sorts in;
- change the snapshot format. Every 1.x release writes snapshots with `version: 1` and loads the snapshots of every other 1.x release;
- drop a Node version that `engines` in `package.json` accepts, today `>=22`.

## Minor releases

A minor release can:

- add an export, an option or an error code. Give a `switch` over `error.code` a `default` branch, so a new code does not break it;
- change the BM25 style score within what [Ranking](query-and-ranking.md#ranking) describes. That reorders only hits that tie on the four keys before it.

## Patch releases

A patch release fixes behaviour that does not match these pages.
