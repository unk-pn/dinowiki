import { expect, test } from 'bun:test';

import { relation } from './science';
test('distinguishes touching, overlapping, point and unresolved records', () => {
  const stage = {
    key: 'Cenomanian',
    epoch: 'Late Cretaceous',
    fromMa: 100.5,
    toMa: 93.9,
    examples: [],
  };
  function classify(fromMa: number | null, toMa: number | null) {
    return relation({ epochKeys: [], stageKeys: [], resolution: null, fromMa, toMa }, stage);
  }
  expect(classify(100.5, 93.9)).toBe('overlap');
  expect(classify(113.2, 100.5)).toBe('touch');
  expect(classify(93.9, 90)).toBe('touch');
  expect(classify(99, 99)).toBe('point');
  expect(classify(93.9, 93.9)).toBe('edge');
  expect(classify(90, 99)).toBe('unknown');
  expect(classify(null, 95)).toBe('unknown');
  expect(classify(120, 115)).toBe('apart');
});
