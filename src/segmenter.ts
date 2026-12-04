import { TyposeekError } from './core/errors';
import type { TokenSpan, Tokenizer } from './types';

interface SegmenterRuntime {
  readonly Segmenter?: typeof Intl.Segmenter;
}

function availableSegmenter(): typeof Intl.Segmenter {
  const runtime: SegmenterRuntime = Intl;
  const { Segmenter } = runtime;
  if (typeof Segmenter !== 'function') {
    throw new TyposeekError('SEGMENTER_UNAVAILABLE', 'Intl.Segmenter is not available in this runtime');
  }
  return Segmenter;
}

/**
 * Creates a tokenizer that keeps the word-like segments of `Intl.Segmenter`, for languages written without spaces.
 * Pass the same tokenizer to `loadIndex`.
 *
 * @param locales - The locales `Intl.Segmenter` uses; the runtime default when left out.
 * @throws `TyposeekError` with `SEGMENTER_UNAVAILABLE` when the runtime has no `Intl.Segmenter`.
 * @see {@link https://github.com/d2a8k3u/typoseek/blob/main/docs/pipeline.md#segmenter | Segmenter}
 * @public
 */
export function createSegmenterTokenizer(locales?: string | readonly string[]): Tokenizer {
  const Segmenter = availableSegmenter();
  const segmenter = new Segmenter(locales, { granularity: 'word' });
  return function* wordSpans(text: string): Generator<TokenSpan, undefined> {
    for (const { segment, index, isWordLike } of segmenter.segment(text)) {
      if (isWordLike === true) {
        yield { start: index, end: index + segment.length };
      }
    }
    return undefined;
  };
}

export type { TokenSpan, Tokenizer } from './types';
