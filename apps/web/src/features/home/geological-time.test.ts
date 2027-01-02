import { expect, test } from 'bun:test';

import { geologicalTime } from './geological-time';

test('keeps the epoch link while choosing a landscape by period', () => {
  for (const period of ['Triassic', 'Jurassic', 'Cretaceous'] as const) {
    const interval = 'Late ' + period;
    expect(geologicalTime([interval])).toEqual({ period, interval });
    expect(geologicalTime(['Early ' + period, interval])).toEqual({ period, interval: period });
  }
});
test('uses the overview and neutral panorama when a period is uncertain', () => {
  for (const keys of [[], ['Unknown'], ['Late Jurassic', 'Early Cretaceous']]) {
    expect(geologicalTime(keys)).toEqual({ period: undefined, interval: undefined });
  }
});
