import { beforeEach, expect, test, vi } from 'vitest';
import { infixGrams } from '../../../src/core/expand.ts';
import { search } from '../../../src/engine/one-shot.ts';

vi.mock(import('../../../src/core/expand.ts'), async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, infixGrams: vi.fn(original.infixGrams) };
});

const ITEMS = ['red fox', 'fox den', 'night owl'];

beforeEach(() => {
  vi.mocked(infixGrams).mockClear();
});

test('one-shot search with infix off builds no infix gram lists', () => {
  search(ITEMS, 'fox', { infix: false });

  expect(infixGrams).not.toHaveBeenCalled();
});

test('one-shot search with infix on builds infix gram lists for the item terms', () => {
  search(ITEMS, 'fox');

  const listedTerms = vi.mocked(infixGrams).mock.calls.map(([term]) => term);
  expect(listedTerms.sort()).toEqual(['den', 'fox', 'night', 'owl', 'red']);
});
