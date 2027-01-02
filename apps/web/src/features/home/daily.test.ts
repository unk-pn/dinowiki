import { expect, test } from 'bun:test';

import { illustratedGenera as cycle } from '@/shared/lib/genus-imagery';

import { dailyGenus, panoramaWidth, recentDays } from './daily';

test('changes at UTC midnight and visits every primary illustration once per cycle', () => {
  const pick = (day: number) => dailyGenus(new Date(Date.UTC(2026, 11, 31 + day)));
  expect(dailyGenus(new Date('2027-01-01T02:59:59+03:00'))).toBe(pick(0));
  expect(dailyGenus(new Date('2027-01-01T00:00:00Z'))).toBe(pick(1));
  expect(new Set(cycle.map((_, i) => pick(i)))).toEqual(new Set(cycle));
  expect(pick(0)).toBe(pick(cycle.length));
});

test('includes five consecutive UTC dates across the new year', () => {
  const days = recentDays(new Date('2027-01-02T23:59:59Z'));
  expect(days.map((day) => day.date)).toEqual([
    '2027-01-02',
    '2027-01-01',
    '2026-12-31',
    '2026-12-30',
    '2026-12-29',
  ]);
  for (const day of days) expect(day.genus).toBe(dailyGenus(new Date(day.date)));
});

test('keeps Adasaurus visible and smaller than Acrocanthosaurus', () => {
  const small = panoramaWidth({ min: 2.39, max: 3.5 });
  const large = panoramaWidth({ min: 11, max: 12.2 });
  expect(small).toBeGreaterThan(0);
  expect(large).toBeGreaterThan(small * 2);
  expect(panoramaWidth(null)).toBe(70);
});
