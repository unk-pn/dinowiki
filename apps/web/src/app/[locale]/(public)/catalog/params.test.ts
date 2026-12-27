import { expect, test } from 'bun:test';
import { parseCatalogParams } from './params';

test('normalizes a single query and accepts only positive decimal pages', () => {
  expect(parseCatalogParams(['  e\u0301  '], ['02'])).toEqual({
    q: 'é',
    page: 2,
  });
  for (const page of [
    [],
    ['2', '3'],
    ['0'],
    ['+2'],
    ['2e1'],
    [' 2'],
    ['9007199254740992'],
  ]) {
    expect(parseCatalogParams(['a', 'b'], page)).toEqual({ q: '', page: 1 });
  }
});
