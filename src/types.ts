/**
 * The id of a record, read from the key that `IndexOptions.idKey` names.
 *
 * @public
 */
export type Id = string | number;

/**
 * A matched token in a value as `[start, end)` UTF-16 offsets, so `value.slice(start, end)` is the token.
 *
 * @public
 */
export type Range = readonly [start: number, end: number];

/**
 * A token a {@link Tokenizer} found, as UTF-16 offsets into the text.
 *
 * @public
 */
export interface TokenSpan {
  /** Offset of the token's first code unit. */
  readonly start: number;
  /** Offset after the token's last code unit, so the span is `[start, end)`. */
  readonly end: number;
}

/**
 * Splits text into tokens. Spans must be ordered, non-empty and inside the text, otherwise the index throws
 * `INVALID_TOKEN_SPAN`. The same text must always give the same spans.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/pipeline.md#custom-pipeline-and-stemmer | Custom pipeline and stemmer}
 * @public
 */
export type Tokenizer = (text: string) => Iterable<TokenSpan>;

/**
 * Maps a token to the term that is indexed and searched. It must return a string, otherwise the index throws
 * `INVALID_PIPELINE_OUTPUT`, and the same token must always give the same term. A term that becomes empty is dropped.
 *
 * @public
 */
export type Normalizer = (term: string) => string;

/**
 * Maps a normalized term that is not a stop word to its stem. It must return a string, otherwise the index throws
 * `INVALID_PIPELINE_OUTPUT`, and the same term must always give the same stem.
 *
 * @public
 */
export type Stemmer = (term: string) => string;

/**
 * The functions that turn text into terms: `tokenize`, then `normalize`, then the stop word check, then `stem`.
 * Functions are not serialized, so `loadIndex` needs the ones the index was built with.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/pipeline.md#custom-pipeline-and-stemmer | Custom pipeline and stemmer}
 * @public
 */
export interface PipelineFunctions {
  /**
   * Splits text into tokens.
   *
   * @defaultValue `tokenize`: runs of letters, digits and combining marks
   */
  readonly tokenize?: Tokenizer;
  /**
   * Maps each token to its term.
   *
   * @defaultValue `foldTerm`
   */
  readonly normalize?: Normalizer;
  /**
   * Maps each term to its stem.
   *
   * @defaultValue no stemming
   */
  readonly stem?: Stemmer;
}

/**
 * {@link PipelineFunctions} and the stop words.
 *
 * @public
 */
export interface PipelineOptions extends PipelineFunctions {
  /**
   * Words that are neither indexed nor searched. They are normalized with `normalize` before the comparison, and
   * a snapshot keeps them.
   *
   * @defaultValue none
   */
  readonly stopWords?: Iterable<string>;
}

/**
 * Caps on search input. A snapshot keeps them.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/options.md#limits | Limits}
 * @public
 */
export interface Limits {
  /**
   * The most code points in a query, from 1 to 4096. A longer query throws `QUERY_TOO_LONG` unless `truncateQuery`
   * is set.
   *
   * @defaultValue 256
   */
  readonly maxQueryLength: number;
  /**
   * The most tokens in a query, from 1 to 64. More throw `TOO_MANY_TERMS` unless `truncateQuery` is set.
   *
   * @defaultValue 16
   */
  readonly maxQueryTerms: number;
  /**
   * The most indexed terms one query term matches, from 1 to 1000. Further matches are dropped without an error.
   *
   * @defaultValue 50
   */
  readonly maxExpansions: number;
}

/**
 * The dotted paths into `T`, at most 5 levels deep, that lead to a `Leaf` value. Arrays are unwrapped at every level.
 * `Depth` counts the levels while the type recurses: leave it out.
 *
 * @public
 */
export type KeyPath<T, Leaf, Depth extends readonly unknown[] = []> = Depth['length'] extends 5
  ? never
  : T extends object
    ? {
        [K in keyof T]-?: K extends string
          ? NonNullable<T[K]> extends infer Value
            ? Value extends Leaf
              ? K
              : Value extends readonly (infer Element)[]
                ? KeyPath<{ readonly [Key in K]: Element }, Leaf, Depth>
                : `${K}.${KeyPath<Value, Leaf, [...Depth, unknown]>}`
            : never
          : never;
      }[keyof T]
    : never;

/**
 * The paths `keys` accepts: those that lead to strings or numbers.
 *
 * @public
 */
export type TextPath<T> = KeyPath<T, string | number>;

/**
 * The paths `filter` and `sortBy` accept: those that lead to strings, numbers, booleans, dates or `null`.
 *
 * @public
 */
export type ValuePath<T> = KeyPath<T, string | number | boolean | Date | null>;

/**
 * The keys of `T` whose value is an {@link Id}.
 *
 * @public
 */
export type IdKey<T> = { [K in keyof T]-?: T[K] extends Id ? K : never }[keyof T] & string;

/**
 * A path to index, or `{ path, weight }`. `weight` is a finite number above 0, default 1, and multiplies the term
 * frequency in that key before saturation.
 *
 * @public
 */
export type KeySpec<T> = TextPath<T> | { readonly path: TextPath<T>; readonly weight: number };

/**
 * Options of `createIndex`. An unknown key throws `INVALID_OPTION`.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/options.md#index-options | Index options}
 * @public
 */
export interface IndexOptions<T> extends PipelineOptions {
  /**
   * The key of each record's unique id. Its value must be a finite number, or a non-empty string other than
   * `__proto__`, `constructor` and `prototype`.
   */
  readonly idKey: NoInfer<IdKey<T>>;
  /**
   * The paths to index, each at most once. A path has 1 to 5 dotted segments, and only string and finite number
   * values are indexed.
   */
  readonly keys: readonly NoInfer<KeySpec<T>>[];
  /** Caps on search input. A field left out keeps its default. */
  readonly limits?: Partial<Limits>;
}

/**
 * How many edits a query term allows, by its length in code points. A shorter term matches exactly, and no term
 * allows more than 2 edits. The distance is optimal string alignment, so two swapped adjacent letters are one edit.
 *
 * @public
 */
export interface TypoTolerance {
  /**
   * The shortest term that allows 1 edit, at least 1.
   *
   * @defaultValue 4
   */
  readonly minLengthForOne?: number;
  /**
   * The shortest term that allows 2 edits: an integer not below `minLengthForOne`, or `Infinity`.
   *
   * @defaultValue 8
   */
  readonly minLengthForTwo?: number;
}

/**
 * The bounds of a range filter, each a finite number or a valid `Date`. At least one is needed.
 *
 * @public
 */
export interface RangeBounds {
  /** Greater than. */
  readonly gt?: number | Date;
  /** Greater than or equal. */
  readonly gte?: number | Date;
  /** Less than. */
  readonly lt?: number | Date;
  /** Less than or equal. */
  readonly lte?: number | Date;
}

/**
 * A predicate, `{ key, equals }` or `{ key, range }`. `equals` takes a string, a finite number, a boolean or `null`.
 * The key may name a field that is not indexed.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/options.md#search-options | Search options}
 * @public
 */
export type Filter<T> =
  | ((item: T) => boolean)
  | { readonly key: ValuePath<T>; readonly equals: string | number | boolean | null }
  | { readonly key: ValuePath<T>; readonly range: RangeBounds };

/**
 * Orders hits by a value instead of relevance. Ties keep the original order.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/options.md#search-options | Search options}
 * @public
 */
export interface SortBy<T> {
  /**
   * The path whose first value orders the hits. Numbers and dates compare by value, strings by UTF-16 code units,
   * and `false` comes before `true`. The key may name a field that is not indexed.
   */
  readonly key: ValuePath<T>;
  /**
   * Ascending puts numbers and dates first, then strings, then booleans. A record without a value comes last in
   * both directions.
   *
   * @defaultValue `'asc'`
   */
  readonly direction?: 'asc' | 'desc';
}

/**
 * Options of a search. An unknown key throws `INVALID_OPTION`.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/options.md#search-options | Search options}
 * @public
 */
export interface SearchOptions<T> {
  /**
   * `'and'` needs every query term, `'or'` needs one.
   *
   * @defaultValue `'and'`
   */
  readonly mode?: 'and' | 'or';
  /**
   * The last query token also matches terms that start with it.
   *
   * @defaultValue `true`
   */
  readonly prefix?: boolean;
  /**
   * The last query token, from 3 code points, also matches inside terms without typos.
   *
   * @defaultValue `true`
   */
  readonly infix?: boolean;
  /**
   * `false` turns typo tolerance off.
   *
   * @defaultValue `{ minLengthForOne: 4, minLengthForTwo: 8 }`
   */
  readonly typos?: false | TypoTolerance;
  /**
   * Compares terms with case and diacritics folded. With `false`, every clause compares the original tokens after
   * NFC normalization.
   *
   * @defaultValue `true`
   */
  readonly fold?: boolean;
  /** A filter, or an array of filters that must all hold. */
  readonly filter?: Filter<T> | readonly Filter<T>[];
  /** Orders hits by a value instead of relevance. */
  readonly sortBy?: SortBy<T>;
  /**
   * The most hits on the page, an integer from 0 to 1000.
   *
   * @defaultValue 20
   */
  readonly limit?: number;
  /**
   * The hits to skip before the page, an integer from 0.
   *
   * @defaultValue 0
   */
  readonly offset?: number;
  /**
   * Cuts a query over `maxQueryLength` or `maxQueryTerms` to the cap instead of throwing.
   *
   * @defaultValue `false`
   */
  readonly truncateQuery?: boolean;
}

/**
 * The matched tokens in one value of a hit.
 *
 * @public
 */
export interface FieldMatch {
  /** The path as given in `keys`, or an empty string for one-shot string items. */
  readonly key: string;
  /** The position among the values the path resolves to, nested arrays flattened depth first. */
  readonly valueIndex: number;
  /** The matched whole tokens. A number value is matched as `String(value)`. */
  readonly ranges: readonly Range[];
}

/**
 * A hit of `SearchIndex.search`.
 *
 * @public
 */
export interface IndexHit<T> {
  /** The record's id. */
  readonly id: Id;
  /** The indexed record object, by reference. */
  readonly item: T;
  /** Where the record matched. */
  readonly matches: readonly FieldMatch[];
}

/**
 * A hit of the one-shot `search`.
 *
 * @public
 */
export interface ArrayHit<T> {
  /** The item's position in the searched array. */
  readonly refIndex: number;
  /** The searched item. */
  readonly item: T;
  /** Where the item matched. */
  readonly matches: readonly FieldMatch[];
}

/**
 * One page of search results.
 *
 * @public
 */
export interface SearchResponse<H> {
  /** Every match after filters, not only those on the page. */
  readonly total: number;
  /** The hits from `offset`, at most `limit` of them. */
  readonly hits: readonly H[];
}

/**
 * The part of an `AbortSignal` that `addAllAsync` reads. Any `AbortSignal` fits.
 *
 * @public
 */
export interface AbortSignalLike {
  /** Whether the run should stop. */
  readonly aborted: boolean;
  /** The `cause` of the `ABORTED` error. */
  readonly reason?: unknown;
}

/**
 * Options of `SearchIndex.addAllAsync`.
 *
 * @public
 */
export interface AsyncAddOptions {
  /** Stops the run. The index then holds what it held before, and the promise rejects with `ABORTED`. */
  readonly signal?: AbortSignalLike;
}

/**
 * An index from `createIndex` or `loadIndex`. It holds the records by reference: do not change an indexed record
 * until you pass it to `update` or remove it.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/serialization.md#indexed-records | Indexed records}
 * @public
 */
export interface SearchIndex<T> {
  /** The number of indexed records. */
  readonly size: number;
  /** Tells whether a record with this id is indexed. */
  has(id: Id): boolean;
  /**
   * Adds a record.
   *
   * @throws `TyposeekError` with `DUPLICATE_ID` when the id is indexed, `INDEX_BUSY` while `addAllAsync` runs, or
   * another code when the record is rejected.
   */
  add(record: T): void;
  /**
   * Adds records as one batch. Every record is checked before the first is added, so a rejected batch adds nothing.
   *
   * @throws `TyposeekError` with the `recordIndex` of the failing record, and the codes of `add`.
   */
  addAll(records: readonly T[]): void;
  /**
   * Adds records like `addAll`, in slices that yield between them so a page stays responsive. While it runs, `add`,
   * `addAll`, `update`, `remove` and `toJSON` throw `INDEX_BUSY`.
   *
   * @returns A promise that rejects with the errors of `addAll`, or with `ABORTED` after `signal` aborts.
   */
  addAllAsync(records: readonly T[], options?: AsyncAddOptions): Promise<void>;
  /**
   * Replaces the record that has this record's id. The same object is accepted, and the record keeps its place in
   * the original order.
   *
   * @throws `TyposeekError` with `UNKNOWN_ID` when no record has the id, `INDEX_BUSY` while `addAllAsync` runs, or
   * another code when the record is rejected.
   */
  update(record: T): void;
  /**
   * Removes the record with this id.
   *
   * @throws `TyposeekError` with `UNKNOWN_ID` when no record has the id, or `INDEX_BUSY` while `addAllAsync` runs.
   */
  remove(id: Id): void;
  /**
   * Searches the index. A query with no terms left (empty, or only stop words) returns every record in the original
   * order; filters, sorting and paging still apply.
   *
   * @throws `TyposeekError` with `QUERY_TOO_LONG` or `TOO_MANY_TERMS` when the query is over `limits` and
   * `truncateQuery` is not set, or `INVALID_OPTION` when an option is invalid.
   * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/query-and-ranking.md | Query syntax and ranking}
   */
  search(query: string, options?: SearchOptions<T>): SearchResponse<IndexHit<T>>;
  /**
   * Writes a snapshot for `loadIndex`. It holds the records by reference, so they must survive `JSON.stringify` or
   * a structured clone.
   *
   * @throws `TyposeekError` with `INDEX_BUSY` while `addAllAsync` runs.
   */
  toJSON(): SerializedIndex;
}

/**
 * Options of the one-shot `search` over strings: {@link SearchOptions} without `sortBy`, predicate filters only,
 * {@link PipelineOptions} and `limits`.
 *
 * @public
 */
export type StringSearchOptions = Omit<SearchOptions<string>, 'filter' | 'sortBy'> &
  PipelineOptions & {
    readonly limits?: Partial<Limits>;
    readonly filter?: ((item: string) => boolean) | readonly ((item: string) => boolean)[];
  };

/**
 * Options of the one-shot `search` over objects: {@link SearchOptions}, {@link PipelineOptions}, `limits` and the
 * `keys` to search.
 *
 * @public
 */
export type ObjectSearchOptions<T> = SearchOptions<T> &
  PipelineOptions & { readonly limits?: Partial<Limits>; readonly keys: readonly KeySpec<T>[] };

/**
 * A snapshot from `SearchIndex.toJSON`, for `loadIndex`. It also holds the records, token streams, stop terms and
 * limits, but only `format` and `version` are part of the API.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/serialization.md | Indexed records and serialization}
 * @public
 */
export interface SerializedIndex {
  /** Marks the object as a typoseek snapshot. */
  readonly format: 'typoseek-index';
  /** The snapshot format. Every 1.x release writes and reads version 1. */
  readonly version: 1;
}

/**
 * Caps `loadIndex` checks before it builds the index, each a positive integer. Over any of them it throws
 * `SERIALIZED_INDEX_TOO_LARGE`. Lower them for snapshots from untrusted sources.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/options.md#load-options | Load options}
 * @public
 */
export interface LoadLimits {
  /**
   * The most records.
   *
   * @defaultValue 1,000,000
   */
  readonly maxRecords: number;
  /**
   * The most distinct token spellings.
   *
   * @defaultValue 5,000,000
   */
  readonly maxSurfaces: number;
  /**
   * The most token stream slots over all records: one per token and one per boundary between keys and values.
   *
   * @defaultValue 50,000,000
   */
  readonly maxTokens: number;
  /**
   * The most stop terms.
   *
   * @defaultValue 10,000
   */
  readonly maxStopTerms: number;
  /**
   * The most UTF-16 code units of text plus array slots walked, holes included, over all records and key paths.
   *
   * @defaultValue 1,000,000,000
   */
  readonly maxTextLength: number;
}

/**
 * Options of `loadIndex`: the pipeline functions the index was built with, and `loadLimits`. Stop words and limits
 * come from the snapshot, so passing them throws `INVALID_OPTION`.
 *
 * @public
 */
export interface LoadOptions extends PipelineFunctions {
  /** Caps on the snapshot. A field left out keeps its default. */
  readonly loadLimits?: Partial<LoadLimits>;
}
