import { expect, test } from 'bun:test';

import { illustratedGenera as cycle } from '@/shared/lib/genus-imagery';

import { dailyGenus } from './daily';

test('changes at UTC midnight and visits every primary illustration once per cycle', () => {
  const pick = (day: number) => dailyGenus(new Date(Date.UTC(2026, 11, 31 + day)));
  expect(dailyGenus(new Date('2027-01-01T02:59:59+03:00'))).toBe(pick(0));
  expect(dailyGenus(new Date('2027-01-01T00:00:00Z'))).toBe(pick(1));
  expect(new Set(cycle.map((_, i) => pick(i)))).toEqual(new Set(cycle));
  expect(pick(0)).toBe(pick(cycle.length));
});
