# typoseek

## 0.2.0

### Minor Changes

- Option objects, nested ones included, throw `INVALID_OPTION` on a key they do not take, so a misspelled option such as `limits: { maxQueryLen: 5 }` no longer passes silently. Fix or remove such keys before upgrading. `loadIndex` applies the same rule to the `keys` entries of a snapshot.

## 0.1.1

### Patch Changes

- The README compares typoseek with other libraries, shows a banner and links the reference in `docs/` on GitHub.

## 0.1.0

### Minor Changes

- First release: typo-tolerant word, prefix and infix search over strings and objects through `createIndex` and the one-shot `search`, index snapshots through `loadIndex` in `typoseek/serialize`, and `Intl.Segmenter` word splitting through `createSegmenterTokenizer` in `typoseek/segmenter`.
