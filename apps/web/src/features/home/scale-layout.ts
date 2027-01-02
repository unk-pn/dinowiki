import type { GenusImagery } from '@/shared/lib/genus-imagery';

// Left, top, right and ground in the 640 px registry variants. Keyed by artwork
// revision so that replacing a drawing never applies another pose's margins.
const bounds: Record<string, readonly [number, number, number, number]> = {
  '19a02ff4e6bd': [6, 4, 628, 203],
  '79d4733bc1f9': [6, 7, 629, 280],
  d5289bca7846: [19, 18, 625, 227],
  '84809e79b1c3': [8, 30, 631, 231],
  '7cdd303849df': [16, 43, 597, 251],
  '9351e2bb3797': [13, 15, 635, 398],
  '386e47b10e03': [19, 82, 620, 277],
  f9b840a82168: [27, 27, 612, 299],
  '3444980d5217': [27, 49, 607, 227],
};

export function scaleLayout(work: GenusImagery, length: number, width: number, height: number) {
  const narrow = width < 560;
  const fullHeight = (640 * work.height) / work.width;
  const [left, top, right, ground] = bounds[work.originalSha256.slice(0, 12)] ?? [
    0,
    0,
    640,
    fullHeight,
  ];
  const metresHigh = (length * (ground - top)) / (right - left);
  const span = Math.max(16, Math.ceil(length / 4) * 4);
  const baseline = height - (narrow ? 28 : 34);
  const unit = Math.min(
    (width - (narrow ? 8 : 24)) / (span + 1.6),
    (baseline - 5) / Math.max(5.06, metresHigh)
  );
  const origin = (width - (span + 1.5) * unit) / 2 + 1.25 * unit;
  const ratio = (length * unit) / (right - left);
  return {
    narrow,
    span,
    baseline,
    unit,
    origin,
    animalWidth: length * unit,
    animalHeight: metresHigh * unit,
    image: {
      x: -left * ratio,
      y: baseline - ground * ratio,
      width: 640 * ratio,
      height: fullHeight * ratio,
    },
  };
}
