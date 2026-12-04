---
'typoseek': minor
---

Option objects, nested ones included, throw `INVALID_OPTION` on a key they do not take, so a misspelled option such as `limits: { maxQueryLen: 5 }` no longer passes silently. Fix or remove such keys before upgrading. `loadIndex` applies the same rule to the `keys` entries of a snapshot.
