---
'typoseek': major
---

`SerializedIndex` is no longer generic and shows only `format` and `version`. Replace `SerializedIndex<T>` with `SerializedIndex`, and pass a snapshot to `loadIndex` instead of reading its other fields, which are not part of the API.
