import type { NumericRange } from '@dinowiki/contracts';

import { illustratedGenera as cycle } from '@/shared/lib/genus-imagery';

const epoch = Date.UTC(2026, 11, 22);

export function dailyGenus(date: Date) {
  const day = Math.floor((date.getTime() - epoch) / 86_400_000);
  const genus = cycle.at(day % cycle.length);
  if (!genus) throw new Error('Missing daily illustration');
  return genus;
}

export function recentDays(now: Date) {
  function day(offset: number) {
    const date = new Date(now.getTime() - offset * 86_400_000);
    return { date: date.toISOString().slice(0, 10), genus: dailyGenus(date) };
  }
  return [day(0), day(1), day(2), day(3), day(4)] as const;
}

export function panoramaWidth(length: NumericRange | null | undefined) {
  if (!length) return 70;
  return Math.min(100, Math.max(32, (length.min + length.max) * 3.3));
}
