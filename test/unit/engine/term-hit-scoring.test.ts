import { expect, test, vi } from 'vitest';
import { visitFieldFrequencies } from '../../../src/engine/state.ts';
import { buildState, hitIds, searchState } from '../../support/engine.ts';

vi.mock(import('../../../src/engine/state.ts'), async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, visitFieldFrequencies: vi.fn(original.visitFieldFrequencies) };
});

test('a record held by an exact and a prefix expansion of one term clause is scored once', () => {
  const state = buildState([{ id: 1, text: 'fox foxes' }], { keys: ['text'] });
  vi.mocked(visitFieldFrequencies).mockClear();

  const response = searchState(state, 'fox');

  expect(hitIds(response)).toEqual([1]);
  expect(visitFieldFrequencies).toHaveBeenCalledTimes(1);
});
