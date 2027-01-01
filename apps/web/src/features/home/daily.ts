import { illustratedGenera as cycle } from '@/shared/lib/genus-imagery';

const epoch = Date.UTC(2026, 11, 22);

export function dailyGenus(date: Date) {
  const day = Math.floor((date.getTime() - epoch) / 86_400_000);
  const genus = cycle.at(day % cycle.length);
  if (!genus) throw new Error('Missing daily illustration');
  return genus;
}
