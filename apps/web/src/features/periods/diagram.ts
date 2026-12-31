import type { Interval } from '@dinowiki/contracts';
interface Camera {
  young: number;
  span: number;
  h: number;
}
interface Position {
  weight: number;
  nameWeight: number;
  label: number;
  anchor: number;
}
interface Row extends Position {
  u: Interval;
  el: HTMLButtonElement;
  pick: HTMLElement;
  lead: SVGPathElement;
  i: number;
}
function at<T>(a: T[], i: number): T {
  const value = a.at(i);
  if (value === undefined) throw new Error('Missing layer');
  return value;
}
export function createDiagram(
  box: HTMLElement,
  units: Interval[],
  describe: (u: Interval) => string,
  fmt: (n: number) => string,
  select: (id: string) => void
) {
  const media = matchMedia('(max-width:780px)'),
    ink: Record<string, string> = { Triassic: '--tri', Jurassic: '--jur', Cretaceous: '--cre' };
  let unit: Interval | undefined;
  const periods = units.filter((u) => u.kind === 'period');
  // Keep texture samples in age coordinates across every zoom level.
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const clamp = (v: number, l = 0, h = 1) => Math.max(l, Math.min(v, h)),
    mix = (a: number, b: number, t: number) => a + (b - a) * t,
    smooth = (t: number) => ((t = clamp(t)), t * t * (3 - 2 * t));
  const ordered = periods.slice().reverse(),
    base = at(ordered, 0).younger,
    total = at(ordered, -1).older - base,
    W = 195,
    world = 405;
  const geoy = (a: number) => ((a - base) * world) / total;
  box.innerHTML =
    '<canvas class="b-core" id="b-material" aria-hidden="true"></canvas><div class="b-picks" aria-hidden="true"></div><svg class="b-connect" aria-hidden="true" focusable="false" viewBox="0 0 100 385" preserveAspectRatio="none"></svg><div class="b-annotations"></div>';

  const canvas = box.querySelector('canvas'),
    connector = box.querySelector('svg'),
    annotations = box.querySelector('.b-annotations'),
    surfaces = box.querySelector('.b-picks');
  const context = canvas?.getContext('2d');
  if (!canvas || !connector || !annotations || !surfaces || !context)
    throw new Error('Missing diagram surface');
  const ctx = context,
    stone = canvas,
    svg = connector,
    holder = annotations,
    picks = surfaces;
  const ticks = new Map<number, HTMLElement>(),
    layers = new Map<string, Row>(),
    palettes = new Map<
      string,
      Record<'face' | 'ink' | 'paper' | 'side' | 'mineral' | 'amber', string>
    >();
  let camera: Camera,
    target: ReturnType<typeof makeView>,
    raf = 0,
    painted: Row[] = [],
    hot: string | undefined;
  const yAt = (a: number) => ((a - camera.young) * camera.h) / camera.span;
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
  function dredge() {
    if (!camera) return;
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
  function rowFor(u: Interval) {
    if (layers.has(u.id)) return layers.get(u.id);
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'b-layer';
    el.dataset.unit = u.id;
    const strong = document.createElement('strong');
    strong.textContent = u.name;
    el.append(strong);
    el.setAttribute('aria-label', describe(u));
    const pick = document.createElement('div');
    pick.className = 'b-surface b-hit';
    pick.dataset.rock = u.id;
    const lead = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    lead.setAttribute('vector-effect', 'non-scaling-stroke');
    lead.setAttribute('fill', 'none');
    lead.setAttribute('stroke-width', '.8');
    holder.append(el);
    picks.append(pick);
    svg.append(lead);
    const row = { u, el, pick, lead, weight: 0, i: 0, anchor: 0, label: 0, nameWeight: 0 };
    layers.set(u.id, row);
    return row;
  }
  function tick(v: number) {
    let el = ticks.get(v);
    if (el) return el;
    el = document.createElement('span');
    el.setAttribute('aria-hidden', 'true');
    el.className = 'b-tick';
    el.dataset.age = String(v);
    el.textContent = fmt(v);
    holder.append(el);
    ticks.set(v, el);
    return el;
  }
  function makeView() {
    const group = unit?.kind === 'stage' ? units.find((x) => x.id === unit?.parent) : unit,
      list = (group ? units.filter((x) => x.parent === group.id) : periods).slice().reverse();
    const young = at(list, 0).younger,
      old = at(list, -1).older,
      span = old - young,
      h = Math.max(media.matches ? 280 : 385, list.length * (media.matches ? 48 : 53));
    const candidates = [young, old, ...list.map((u) => u.younger)].filter(
        (v, i, a) => a.indexOf(v) === i
      ),
      bounds: number[] = [];
    // Across a scale change, preserve prior readable ages before adding new divisions.
    const prior = (v: number) => ticks.has(v) && !ticks.get(v)?.hidden;
    for (const v of [
      young,
      old,
      ...candidates.slice(2).sort((a, b) => Number(prior(b)) - Number(prior(a)) || a - b),
    ])
      if (!bounds.some((k) => (Math.abs(k - v) * h) / span < 19)) bounds.push(v);
    return { young, span, h, list, bounds, group };
  }
  function layoutRows(t: number, from: Map<string, Position>) {
    const gap = media.matches ? 43 : 46,
      pad = 21,
      h = camera.h,
      x0 = media.matches ? (innerWidth <= 390 ? 41 : 38) : 45,
      tip = media.matches ? 46 : 57;
    const wanted = new Set(target.list.map((u) => u.id));
    const yy = (u: Interval) => yAt((u.younger + u.older) / 2);
    // Displace names only, never the homologous numerical time markers.
    const dest = target.list.map((u) => clamp(yy(u), pad, h - pad));
    for (let i = 1; i < dest.length; i++) dest[i] = Math.max(at(dest, i), at(dest, i - 1) + gap);
    if (at(dest, -1) > h - pad) {
      dest[dest.length - 1] = h - pad;
      for (let i = dest.length - 2; i >= 0; i--)
        dest[i] = Math.min(at(dest, i), at(dest, i + 1) - gap);
    }
    const active = [];
    for (const [id, row] of layers) {
      const { el, pick, lead, u } = row,
        inView = wanted.has(id),
        i = target.list.indexOf(u),
        prev = from.get(id)?.weight ?? 0;
      let a = inView ? mix(prev, 1, smooth((t - 0.05) / 0.7)) : mix(prev, 0, smooth(t / 0.45));
      if (t === 1) a = +inView;
      row.weight = a;
      if (inView) row.i = i;
      const y = yy(u),
        snapshot = from.get(id),
        startLabel = snapshot?.label ?? y;
      const travel = snapshot ? y - snapshot.anchor : 0;
      const label = inView ? mix(startLabel + travel, at(dest, i), a) : startLabel + travel * 0.28;
      row.label = label;
      row.anchor = y;
      const relevant = yAt(u.older) > -0.5 && yAt(u.younger) < h + 0.5;
      // Give one generation of names the reading space before introducing the next.
      const lastText = snapshot?.nameWeight ?? 0;
      const nameW =
        t === 1
          ? +inView
          : inView
            ? mix(lastText, 1, smooth((t - 0.36) / 0.39))
            : mix(lastText, 0, smooth(t / 0.32));
      row.nameWeight = nameW;
      const show = relevant && nameW > 0.002,
        interactive = show && nameW > 0.22;
      const rockHit = relevant && (inView ? t >= 0.32 || prev > 0.45 : a > 0.08 && t < 0.32);
      el.hidden = !show;
      lead.style.display = show ? '' : 'none';
      pick.hidden = !rockHit;
      el.disabled = !interactive;
      el.tabIndex = interactive ? 0 : -1;
      el.style.opacity = String(nameW);
      el.style.top = label + 'px';
      el.setAttribute('aria-hidden', String(!interactive));
      if (u === unit) el.setAttribute('aria-current', 'true');
      else el.removeAttribute('aria-current');
      pick.style.top = clamp(yAt(u.younger), 0, h) + 'px';
      pick.style.height =
        Math.max(0, Math.min(h, yAt(u.older)) - Math.max(0, yAt(u.younger))) + 'px';
      lead.setAttribute(
        'd',
        'M' +
          x0 +
          ' ' +
          y +
          ' C' +
          (x0 + 2) +
          ' ' +
          y +
          ', ' +
          (tip - 2) +
          ' ' +
          label +
          ', ' +
          tip +
          ' ' +
          label
      );
      lead.setAttribute('stroke', u === unit ? 'var(--amber)' : 'var(--muted)');
      lead.setAttribute('stroke-opacity', String(nameW * (u === unit ? 1 : 0.55)));
      if (a > 0.001) active.push(row);
    }
    painted = active;
    dredge();
  }
  function frameMark(t: number, oldKeys: Map<number, number>, from: Map<string, Position>) {
    box.style.height = camera.h + 'px';
    svg.setAttribute('viewBox', '0 0 100 ' + camera.h);
    const next = target.bounds,
      locked = next.filter((a) => oldKeys.has(a)),
      out = [...oldKeys.keys()].filter((a) => !next.includes(a));
    // Fade outgoing labels before new divisions fill their space. Retain the
    // current opacity on interruption, including a partially revealed shared date.
    const visible: number[] = [];
    for (const v of [...locked, ...out, ...next.filter((x) => !oldKeys.has(x))]) {
      const el = ticks.get(v);
      if (!el) continue;
      const y = clamp(yAt(v), 0, camera.h);
      const initial = oldKeys.get(v) ?? 0;
      const stays = next.includes(v);
      const opacity = stays
        ? mix(initial, 1, smooth((t - (initial ? 0 : 0.46)) / 0.54))
        : initial * (1 - smooth(t / 0.46));
      if (opacity <= 0) continue;
      const distance = Math.min(...visible.map((k) => Math.abs(y - clamp(yAt(k), 0, camera.h))));
      const edge = smooth(1 - Math.abs(y - yAt(v)) / 24);
      const alpha = edge * opacity * (t === 1 ? 1 : smooth((distance - 16) / 3));
      if (alpha <= 0) continue;
      visible.push(v);
      el.style.opacity = String(alpha);
      el.style.top = y + 'px';
    }
    for (const [v, el] of ticks) el.hidden = !visible.includes(v);
    layoutRows(t, from);
  }
  function settle() {
    if (!target) return;
    cancelAnimationFrame(raf);
    raf = 0;
    camera = { young: target.young, span: target.span, h: target.h };
    frameMark(1, new Map(), new Map());
    box.removeAttribute('data-moving');
  }
  function diagram(animate = false) {
    const from = camera && { ...camera },
      oldKeys = new Map(
        [...ticks]
          .filter(([, el]) => !el.hidden)
          .map(([v, el]) => [v, Number(el.style.opacity || 1)])
      ),
      weights = new Map(
        [...layers].map(([id, r]) => [
          id,
          { weight: r.weight, nameWeight: r.nameWeight, label: r.label, anchor: r.anchor },
        ])
      );
    cancelAnimationFrame(raf);
    target = makeView();
    target.list.forEach(rowFor);
    target.bounds.forEach(tick);
    if (
      !from ||
      animate !== true ||
      reduced.matches ||
      Math.min(from.young + from.span, target.young + target.span) <
        Math.max(from.young, target.young) - 1e-7 ||
      (Math.abs(target.span - from.span) < 1e-6 && Math.abs(target.young - from.young) < 1e-6)
    ) {
      settle();
      return;
    }
    box.dataset.moving = target.span < from.span ? 'in' : 'out';
    const end = { ...target },
      start = performance.now(),
      duration = 790;
    function flight(now: number) {
      if (reduced.matches) {
        settle();
        return;
      }
      const u = clamp((now - start) / duration),
        t = smooth(u),
        span = from.span * Math.pow(end.span / from.span, t),
        q = Math.abs(end.span - from.span) > 1e-7 ? (span - from.span) / (end.span - from.span) : t;
      // Lerp domain ends in a common age system. A shared top/bottom never drifts.
      camera = { young: mix(from.young, end.young, q), span, h: mix(from.h, end.h, t) };
      frameMark(u, oldKeys, weights);
      if (u < 1) raf = requestAnimationFrame(flight);
      else settle();
    }
    flight(start);
  }

  const controller = new AbortController(),
    options = { signal: controller.signal };
  box.addEventListener(
    'click',
    (e) => {
      if (e.target instanceof Element) {
        const el = e.target.closest<HTMLElement>('[data-rock],[data-unit]');
        const id = el?.dataset.rock ?? el?.dataset.unit;
        if (id) select(id);
      }
    },
    options
  );
  picks.addEventListener(
    'pointerover',
    (e) => {
      if (e.target instanceof HTMLElement) {
        hot = e.target.dataset.rock;
        dredge();
      }
    },
    options
  );
  picks.addEventListener(
    'pointerout',
    () => {
      hot = undefined;
      dredge();
    },
    options
  );
  palette();
  const observer = new MutationObserver(() => {
    palette();
    dredge();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  reduced.addEventListener(
    'change',
    () => {
      if (reduced.matches) settle();
    },
    options
  );
  let width = box.clientWidth;
  const resize = new ResizeObserver(() => {
    if (width !== box.clientWidth) {
      width = box.clientWidth;
      diagram(false);
    }
  });
  resize.observe(box);
  return {
    show(next?: Interval) {
      unit = next;
      hot = undefined;
      diagram(true);
    },
    destroy() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resize.disconnect();
      controller.abort();
      box.replaceChildren();
    },
  };
}
