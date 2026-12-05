import { describe, expect, test } from 'vitest';
import { generateDataset, type BenchRecord } from '../../../bench/dataset.ts';
import { generateQueries } from '../../../bench/queries.ts';
import { createIndex } from '../../../src/index.ts';
import type { SearchIndex, SearchOptions } from '../../../src/types.ts';

const SEED = 20261110;

const RECORD_COUNT = 10_000;

const QUERY_COUNT = 40;

const HIT_LIMIT = 10;

const UPDATED_EVERY = 10;

const REMOVED_EVERY = 7;

const dataset = generateDataset({ seed: SEED, size: RECORD_COUNT });

const queries = generateQueries(dataset, { seed: SEED, count: QUERY_COUNT }).map((query) => query.text);

function indexOf(records: readonly BenchRecord[]): SearchIndex<BenchRecord> {
  const index = createIndex<BenchRecord>({ idKey: 'id', keys: ['title', 'body', 'tag'] });
  index.addAll(records);
  return index;
}

function swappedTitleAndBody(record: BenchRecord, neighbour: BenchRecord): BenchRecord {
  return { id: record.id, title: record.body, body: record.title, tag: neighbour.tag };
}

function mutatedIndex(): SearchIndex<BenchRecord> {
  const index = indexOf(dataset.records);
  for (const [position, record] of dataset.records.entries()) {
    const neighbour = dataset.records[(position + 1) % dataset.records.length] ?? record;
    if (position % REMOVED_EVERY === 0) {
      index.remove(record.id);
    } else if (position % UPDATED_EVERY === 0) {
      index.update(swappedTitleAndBody(record, neighbour));
    }
  }
  return index;
}

const PHRASE_SOURCE_STEP = RECORD_COUNT / QUERY_COUNT;

function firstWords(text: string, count: number): readonly string[] {
  return text.split(' ').slice(0, count);
}

function phraseQuery(record: BenchRecord): string {
  return `"${firstWords(record.title, 2).join(' ')}" ${firstWords(record.body, 1).join(' ')}`;
}

const phraseQueries = dataset.records.filter((_, position) => position % PHRASE_SOURCE_STEP === 0).map(phraseQuery);

const negatedQueries = queries.map(
  (query, position) => `${query} -${firstWords(queries[(position + 1) % queries.length] ?? '', 1).join(' ')}`,
);

function hasEvenTagLength(record: BenchRecord): boolean {
  return record.tag.length % 2 === 0;
}

function resultsOf(
  index: SearchIndex<BenchRecord>,
  texts: readonly string[],
  options: SearchOptions<BenchRecord> = {},
): Readonly<Record<string, string>> {
  return Object.fromEntries(
    texts.map((text) => {
      const { total, hits } = index.search(text, { ...options, limit: HIT_LIMIT });
      return [text, `${String(total)}: ${hits.map((hit) => String(hit.id)).join(' ')}`];
    }),
  );
}

describe('search results on the benchmark corpus', () => {
  const index = indexOf(dataset.records);

  test.each([
    ['all terms', queries, {}],
    ['any term', queries, { mode: 'or' }],
    ['diacritics kept', queries, { fold: false }],
    ['a phrase', phraseQueries, {}],
    ['a negated term', negatedQueries, {}],
    ['a predicate filter', queries, { filter: hasEvenTagLength }],
  ] as const)('match and rank the same records for %s', (_, texts, options) => {
    expect(resultsOf(index, texts, options)).toMatchSnapshot();
  });

  test('match and rank the same records after updates and removals', () => {
    expect(resultsOf(mutatedIndex(), queries)).toMatchSnapshot();
  });
});
