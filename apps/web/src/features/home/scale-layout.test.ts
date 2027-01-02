import { expect, test } from 'bun:test';

import { getGenusImagery } from '@/shared/lib/genus-imagery';

import { scaleLayout } from './scale-layout';

for (const [width, height] of [
  [288, 146],
  [1217, 353],
] as const) {
  test('uses the same metre on both axes at ' + width + 'px', () => {
    const work = getGenusImagery('Acrocanthosaurus');
    const small = getGenusImagery('Adasaurus');
    const large = getGenusImagery('Brachiosaurus');
    if (!work || !small || !large) throw new Error('Missing scale illustration');
    const a = scaleLayout(work, 12.2, width, height);
    const b = scaleLayout(small, 3.5, width, height);
    expect(a.unit).toBeCloseTo(b.unit);
    expect(a.animalWidth / b.animalWidth).toBeCloseTo(12.2 / 3.5);
    expect(a.image.width / a.image.height).toBeCloseTo(work.width / work.height);
    expect(a.image.y + (a.image.width * 227) / 640).toBeCloseTo(a.baseline);
    expect(a.image.x + (a.image.width * 19) / 640).toBeCloseTo(0);
    expect(a.animalHeight / a.unit).toBeCloseTo((12.2 * (227 - 18)) / (625 - 19));
    const tall = scaleLayout(large, 22, width, height);
    expect(tall.animalHeight).toBeLessThan(tall.baseline);
    expect(tall.origin + tall.animalWidth).toBeLessThan(width);
  });
}
