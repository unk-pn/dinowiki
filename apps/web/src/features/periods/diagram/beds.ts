import type { Interval } from '@dinowiki/contracts';

import { at } from './geometry';

export function createBeds(periods: Interval[]) {
  const ordered = periods.slice().reverse(),
    base = at(ordered, 0).younger,
    total = at(ordered, -1).older - base,
    world = 405;
  const geoy = (a: number) => ((a - base) * world) / total;
  function seeded(s: string) {
    let k = [...s].reduce((v, c) => (v * 31 + (c.codePointAt(0) ?? 0)) >>> 0, 937);
    return () => (k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  // Grain, fractures and laminae are generated once, in geological coordinates.
  // Finer inscriptions become legible continuously at the resolution of the lens.
  const beds = ordered.map((p, i) => {
    const lo = geoy(p.younger),
      hi = geoy(p.older),
      strata = [],
      grain = [],
      cracks = [],
      veins = [],
      rand = seeded(p.id);
    for (let detail = 0; detail <= 3; detail++) {
      const k = at([1, 4, 12, 32], detail),
        jump = p.id === 'Jurassic' ? 14 : 10;
      for (
        let z = lo + (2 + rand() * 2) / k;
        z < hi - 1 / k;
        z += ((0.7 + rand() * 0.65) * jump) / k
      )
        strata.push({
          z,
          detail,
          phase: rand() * 14,
          amp: (1.05 + rand() * 1.7) / k,
          shine: rand() > 0.51,
        });
      for (let j = 0; j < (hi - lo) * k * (p.id === 'Jurassic' ? 0.78 : 1.55); j++)
        grain.push({
          z: lo + rand() * (hi - lo),
          x: 6 + rand() * 176,
          r: 0.28 + rand() * 0.72,
          detail,
          lens: rand() > (p.id === 'Jurassic' ? 0.75 : 0.87),
        });
    }
    for (let j = 0; j < (hi - lo) / 22; j++)
      veins.push({
        x: 10 + rand() * 65,
        z: lo + rand() * (hi - lo),
        len: 40 + rand() * 92,
        h: 1.9 + rand() * 4,
      });
    for (let j = 0; j < (hi - lo) / 25; j++)
      cracks.push({ x: 25 + rand() * 129, z: lo + rand() * (hi - lo), h: 7 + rand() * 14 });
    for (const a of [strata, grain, cracks, veins]) a.sort((a, b) => a.z - b.z);
    return { p, i, lo, hi, strata, grain, cracks, veins };
  });
  return { beds, geoy };
}
