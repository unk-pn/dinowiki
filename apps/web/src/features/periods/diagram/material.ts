import type { Interval } from '@dinowiki/contracts';

import { createBeds } from './beds';
import { at, type Camera, type Row, smooth } from './geometry';

const W = 195;

const ink: Record<string, string> = { Triassic: '--tri', Jurassic: '--jur', Cretaceous: '--cre' };

export function createMaterial(
  box: HTMLElement,
  ctx: CanvasRenderingContext2D,
  periods: Interval[]
) {
  const stone = ctx.canvas;
  const { beds, geoy } = createBeds(periods);
  const palettes = new Map<
    string,
    Record<'face' | 'ink' | 'paper' | 'side' | 'mineral' | 'amber', string>
  >();
  const xL = (z: number) =>
    11 +
    2.2 * Math.sin(z * 0.116) +
    2.3 * Math.sin(z * 0.034) +
    1.3 * Math.sin(z * 0.64) +
    0.55 * Math.sin(z * 1.35);
  const xR = (z: number) =>
    174 +
    1.9 * Math.sin(z * 0.098) +
    3 * Math.sin(z * 0.041) +
    1.6 * Math.sin(z * 0.75) +
    0.45 * Math.sin(z * 1.2);
  function palette() {
    const span = document.createElement('span');
    span.setAttribute('aria-hidden', 'true');
    span.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
    box.append(span);
    function color(expr: string) {
      span.style.color = expr;
      return getComputedStyle(span).color;
    }
    for (const b of beds) {
      const m = 'var(' + ink[b.p.id] + ')',
        blend = (a: string, n: number, c: string) =>
          'color-mix(in srgb,' + a + ' ' + n + '%, ' + c + ')';
      palettes.set(b.p.id, {
        face: color(blend(m, 44 + (b.i % 3) * 6, 'var(--bg)')),
        side: color(blend(m, 69, 'var(--bg)')),
        ink: color(blend('var(--fg)', 65, m)),
        paper: color('var(--bg)'),
        mineral: color(m),
        amber: color('var(--amber)'),
      });
    }
    span.remove();
  }
  function cut<T extends { z: number }>(a: T[], lo: number, hi: number, visit: (item: T) => void) {
    let l = 0,
      r = a.length;
    while (l < r) {
      const m = (l + r) >> 1;
      if (at(a, m).z < lo) l = m + 1;
      else r = m;
    }
    for (let j = l; j < a.length && at(a, j).z <= hi; j++) visit(at(a, j));
  }
  function draw(
    camera: Camera,
    painted: Row[],
    unit: Interval | undefined,
    hot: string | undefined
  ) {
    const yAt = (a: number) => ((a - camera.young) * camera.h) / camera.span;
    const h = camera.h,
      cssW = stone.clientWidth,
      dpr = Math.min(devicePixelRatio || 1, 2),
      bw = Math.max(1, Math.round(cssW * dpr)),
      bh = Math.max(1, Math.round(h * dpr));
    if (stone.width !== bw) stone.width = bw;
    if (stone.height !== bh) stone.height = bh;
    ctx.setTransform(bw / W, 0, 0, bh / h, 0, 0);
    ctx.clearRect(0, 0, W, h);
    const zy = geoy(camera.young),
      f = h / (geoy(camera.young + camera.span) - zy),
      sy = (z: number) => (z - zy) * f;
    const tints = painted.filter((x) => x.weight > 0.01);
    function stroke(col: string, opacity: number, width = 1) {
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    function fill(col: string, opacity: number = 1) {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = col;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const b of beds) {
      const y0 = sy(b.lo),
        y1 = sy(b.hi);
      if (y1 < 0 || y0 > h + 7) continue;
      const colors = palettes.get(b.p.id),
        lo = Math.max(b.lo, zy - 16 / f),
        hi = Math.min(b.hi, zy + (h + 16) / f);
      if (!colors) continue;
      const edge: [number, number][] = [];
      let yy = sy(lo);
      edge.push([lo, yy]);
      for (yy = Math.ceil((yy + 0.01) / 2.5) * 2.5; yy < sy(hi); yy += 2.5)
        edge.push([zy + yy / f, yy]);
      edge.push([hi, sy(hi)]);
      const front = () => {
        ctx.beginPath();
        edge.forEach(([z, y], i) => (i ? ctx.lineTo(xL(z), y) : ctx.moveTo(xL(z), y)));
        for (let j = edge.length - 1; j >= 0; j--) {
          const [z, y] = at(edge, j);
          ctx.lineTo(xR(z), y);
        }
        ctx.closePath();
      };
      ctx.beginPath();
      edge.forEach(([z, y], i) => (i ? ctx.lineTo(xR(z), y) : ctx.moveTo(xR(z), y)));
      for (let j = edge.length - 1; j >= 0; j--) {
        const [z, y] = at(edge, j);
        ctx.lineTo(xR(z) + 13, y - 5.8);
      }
      ctx.closePath();
      fill(colors.side);
      stroke(colors.ink, 0.38, 0.55);
      ctx.beginPath();
      for (let z = Math.ceil(lo / 4) * 4; z < hi; z += 4) {
        ctx.moveTo(xR(z), sy(z));
        ctx.lineTo(xR(z) + 13, sy(z) - 5.8);
      }
      stroke(colors.ink, 0.43, 0.65);
      front();
      fill(colors.face);
      ctx.save();
      ctx.clip();
      for (const t of tints) {
        if (t.u.period !== b.p.id) continue;
        const top = yAt(t.u.younger),
          bottom = yAt(t.u.older);
        if (t.u.kind !== 'period' && t.i % 2) {
          ctx.globalAlpha = 0.105 * t.weight;
          ctx.fillStyle = t.i % 3 === 1 ? colors.paper : colors.ink;
          ctx.fillRect(0, top, W, bottom - top);
          ctx.globalAlpha = 1;
        }
        if (hot === t.u.id) {
          ctx.globalAlpha = 0.14 * t.weight;
          ctx.fillStyle = colors.mineral;
          ctx.fillRect(0, top, W, bottom - top);
          ctx.globalAlpha = 1;
        }
      }
      const thresholds = [0, 1.3, 4.7, 13],
        weights = thresholds.map((v, i) => (i ? smooth((f - v) / (v * 0.95)) : 1));
      cut(b.veins, lo - 15, hi, (v) => {
        const y = sy(v.z),
          dip = v.h * Math.min(f, 1.7);
        ctx.beginPath();
        ctx.moveTo(v.x, y);
        ctx.quadraticCurveTo(v.x + v.len * 0.42, y + dip, v.x + v.len, y);
        ctx.quadraticCurveTo(v.x + v.len * 0.44, y + dip * 2.35, v.x, y);
        fill(colors.mineral, 0.32);
      });
      // Draw a whole pen pass at once. Samples still stay tied to the same bed
      // and absolute age; only the number of canvas submits is reduced.
      for (let detail = 0; detail < weights.length; detail++) {
        const w = at(weights, detail);
        if (w < 0.001) continue;
        const pass = (off: number) => {
          ctx.beginPath();
          cut(b.strata, lo - 6, hi + 6, (s) => {
            if (s.detail !== detail || (off && !s.shine)) return;
            const y = sy(s.z) + off,
              a = s.amp * Math.min(f, at([2.1, 7, 18, 40], s.detail));
            for (let x = 3; x <= 181; x += 3.8) {
              const yy =
                y +
                a *
                  (Math.sin(x * 0.068 + s.phase) * 0.47 +
                    Math.sin(x * 0.16 + s.phase) * 0.18 +
                    Math.sin(x * 0.017 + s.z / 42) * 0.65);
              if (x === 3) ctx.moveTo(x, yy);
              else ctx.lineTo(x, yy);
            }
          });
        };
        pass(0);
        stroke(colors.ink, (detail ? 0.29 : 0.48) * w, detail ? 0.55 : 0.75);
        pass(1.35);
        stroke(colors.paper, 0.46 * w, 0.65);
        ctx.beginPath();
        cut(b.grain, lo - 1, hi + 1, (q) => {
          if (q.detail !== detail || q.lens) return;
          const y = sy(q.z),
            rr = q.r;
          ctx.moveTo(q.x + rr * 1.3, y);
          ctx.ellipse(q.x, y, rr * 1.3, rr, 0, 0, Math.PI * 2);
        });
        fill(colors.ink, 0.27 * w);
        ctx.beginPath();
        cut(b.grain, lo - 1, hi + 1, (q) => {
          if (q.detail !== detail || !q.lens) return;
          const y = sy(q.z),
            rr = q.r;
          ctx.moveTo(q.x, y);
          ctx.quadraticCurveTo(q.x + 2.2, y - 2.1 * rr, q.x + 3.8, y);
        });
        stroke(colors.ink, 0.41 * w, 0.65);
      }
      ctx.beginPath();
      cut(b.cracks, lo - 25, hi, (q) => {
        const y = sy(q.z),
          s = Math.min(f, 2.4) * q.h;
        ctx.moveTo(q.x, y);
        ctx.lineTo(q.x - 2, y + s * 0.28);
        ctx.lineTo(q.x, y + s * 0.46);
        ctx.lineTo(q.x - 4, y + s);
      });
      stroke(colors.ink, 0.41, 0.8);
      for (const t of tints) {
        if (t.u.period !== b.p.id) continue;
        const top = yAt(t.u.younger),
          bot = yAt(t.u.older);
        ctx.beginPath();
        ctx.moveTo(0, top);
        ctx.lineTo(185, top);
        if (unit === t.u) {
          ctx.moveTo(0, bot);
          ctx.lineTo(185, bot);
        }
        stroke(
          unit === t.u ? colors.amber : colors.ink,
          (unit === t.u ? 0.94 : 0.54) * t.weight,
          unit === t.u ? 1.9 : 0.8
        );
      }
      ctx.restore();
      front();
      stroke(colors.ink, 0.53, 0.6);
    }
  }
  return { draw, palette };
}
