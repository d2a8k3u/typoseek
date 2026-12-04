/**
 * What a {@link TyposeekError} rejected. A minor release can add a code, so give a `switch` over it a `default` branch.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/errors.md | Errors}
 * @public
 */
export type ErrorCode =
  | 'INVALID_OPTION'
  | 'INVALID_RECORD'
  | 'INVALID_ID'
  | 'DUPLICATE_ID'
  | 'UNKNOWN_ID'
  | 'QUERY_TOO_LONG'
  | 'TOO_MANY_TERMS'
  | 'INVALID_TOKEN_SPAN'
  | 'INVALID_PIPELINE_OUTPUT'
  | 'INDEX_BUSY'
  | 'ABORTED'
  | 'INVALID_SERIALIZED_INDEX'
  | 'UNSUPPORTED_VERSION'
  | 'SERIALIZED_INDEX_TOO_LARGE'
  | 'SEGMENTER_UNAVAILABLE';

const KNOWN_ERROR_CODES: Readonly<Record<ErrorCode, true>> = {
  INVALID_OPTION: true,
  INVALID_RECORD: true,
  INVALID_ID: true,
  DUPLICATE_ID: true,
  UNKNOWN_ID: true,
  QUERY_TOO_LONG: true,
  TOO_MANY_TERMS: true,
  INVALID_TOKEN_SPAN: true,
  INVALID_PIPELINE_OUTPUT: true,
  INDEX_BUSY: true,
  ABORTED: true,
  INVALID_SERIALIZED_INDEX: true,
  UNSUPPORTED_VERSION: true,
  SERIALIZED_INDEX_TOO_LARGE: true,
  SEGMENTER_UNAVAILABLE: true,
};

/**
 * Thrown when typoseek rejects caller input. A rejected call leaves the index unchanged. The message names options,
 * limits and counts, never record content, ids or query text. Errors thrown by your own tokenizer, normalizer, stemmer
 * or filter predicate propagate unchanged.
 *
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/errors.md | Errors}
 * @public
 */
export class TyposeekError extends Error {
  /** Always `'TyposeekError'`. {@link isTyposeekError} checks it, because `instanceof` fails across package copies. */
  override readonly name = 'TyposeekError';
  /** What was rejected. */
  readonly code: ErrorCode;
  /** The position of the failing record in a batch or in one-shot items, otherwise `undefined`. */
  readonly recordIndex: number | undefined;

  constructor(code: ErrorCode, message: string, details?: { readonly recordIndex?: number; readonly cause?: unknown }) {
    super(message, details);
    this.code = code;
    this.recordIndex = details?.recordIndex;
  }
}

/**
 * Tells whether `value` is a {@link TyposeekError}, also one thrown by another copy of the package: an object whose
 * `name` is `'TyposeekError'` and whose `code` is an {@link ErrorCode}.
 *
 * @public
 */
export function isTyposeekError(value: unknown): value is TyposeekError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    value.name === 'TyposeekError' &&
    'code' in value &&
    typeof value.code === 'string' &&
    Object.hasOwn(KNOWN_ERROR_CODES, value.code)
  );
}

const INVARIANT_VIOLATION_PREFIX = 'typoseek invariant violated: ';

export function invariantViolation(detail: string): Error {
  return new Error(`${INVARIANT_VIOLATION_PREFIX}${detail}`);
}
