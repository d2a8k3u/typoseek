import { resolveLoadOptions } from '../core/options';
import { indexFromState } from '../engine/create-index';
import { commitRecords, createState, type KeyedState, type PreparedRecord } from '../engine/state';
import type { LoadOptions, SearchIndex } from '../types';
import { validateSnapshot } from './validate';

const NO_LOAD_OPTIONS: LoadOptions = Object.freeze({});

/**
 * Restores an index from a snapshot that `SearchIndex.toJSON` wrote. Pass the tokenizer, normalizer and stemmer the
 * index was built with: a different tokenizer is detected, a different normalizer or stemmer is not and gives wrong
 * results. Stop words and limits come from the snapshot.
 *
 * @throws `TyposeekError` with `INVALID_SERIALIZED_INDEX`, `UNSUPPORTED_VERSION` or `SERIALIZED_INDEX_TOO_LARGE`
 * when it rejects the snapshot, and `INVALID_OPTION` when an option is invalid.
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/serialization.md | Indexed records and serialization}
 * @public
 */
export function loadIndex<T extends object>(data: unknown, options: LoadOptions = NO_LOAD_OPTIONS): SearchIndex<T> {
  const { hooks, loadLimits } = resolveLoadOptions(options);
  const { idKey, fields, pipeline, limits, batch, records } = validateSnapshot(data, loadLimits, hooks);
  const state: KeyedState<T> = createState({ idKey, fields, pipeline, limits });
  commitRecords(state, records as readonly PreparedRecord<T>[], 0, batch);
  return indexFromState(state);
}
