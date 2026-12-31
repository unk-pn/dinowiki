import type { Interval } from '@dinowiki/contracts';

import { at, type Camera, clamp, mix, type Position, type Row, smooth } from './geometry';
import { createMaterial } from './material';

export function createDiagram(
  box: HTMLElement,
  units: Interval[],
  describe: (u: Interval) => string,
  fmt: (n: number) => string,
  select: (id: string) => void
) {
  const media = matchMedia('(max-width:780px)');
  let unit: Interval | undefined;
  const periods = units.filter((u) => u.kind === 'period');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  box.innerHTML =
    '<canvas class="b-core" id="b-material" aria-hidden="true"></canvas><div class="b-picks" aria-hidden="true"></div><svg class="b-connect" aria-hidden="true" focusable="false" viewBox="0 0 100 385" preserveAspectRatio="none"></svg><div class="b-annotations"></div>';

  const canvas = box.querySelector('canvas'),
    connector = box.querySelector('svg'),
    annotations = box.querySelector('.b-annotations'),
    surfaces = box.querySelector('.b-picks');
  const context = canvas?.getContext('2d');
  if (!canvas || !connector || !annotations || !surfaces || !context)
    throw new Error('Missing diagram surface');
  const svg = connector,
    holder = annotations,
    picks = surfaces;
  const ticks = new Map<number, HTMLElement>(),
    layers = new Map<string, Row>();
  let camera: Camera,
    target: ReturnType<typeof makeView>,
    raf = 0,
    painted: Row[] = [],
    hot: string | undefined;
  const yAt = (a: number) => ((a - camera.young) * camera.h) / camera.span;

  const { draw, palette } = createMaterial(box, context, periods);
  function paintMaterial() {
    if (camera) draw(camera, painted, unit, hot);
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
    const mobileAnchor = innerWidth <= 390 ? 41 : 38;
    const gap = media.matches ? 43 : 46,
      pad = 21,
      h = camera.h,
      x0 = media.matches ? mobileAnchor : 45,
      tip = media.matches ? 46 : 57;
    const wanted = new Set(target.list.map((u) => u.id));
    const midpoint = (u: Interval) => yAt((u.younger + u.older) / 2);
    // Displace names only, never the homologous numerical time markers.
    const dest = target.list.map((u) => clamp(midpoint(u), pad, h - pad));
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
      const y = midpoint(u),
        snapshot = from.get(id),
        startLabel = snapshot?.label ?? y;
      const travel = snapshot ? y - snapshot.anchor : 0;
      const label = inView ? mix(startLabel + travel, at(dest, i), a) : startLabel + travel * 0.28;
      row.label = label;
      row.anchor = y;
      const relevant = yAt(u.older) > -0.5 && yAt(u.younger) < h + 0.5;
      // Give one generation of names the reading space before introducing the next.
      const lastText = snapshot?.nameWeight ?? 0;
      const nameW = inView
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
      lead.setAttribute('stroke', u === unit ? 'var(--amber)' : 'var(--muted-foreground)');
      lead.setAttribute('stroke-opacity', String(nameW * (u === unit ? 1 : 0.55)));
      if (a > 0.001) active.push(row);
    }
    painted = active;
    paintMaterial();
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
      const delay = initial ? 0 : 0.46;
      const opacity = stays
        ? mix(initial, 1, smooth((t - delay) / 0.54))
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
  function updateView(mode: 'instant' | 'flight') {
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
      mode === 'instant' ||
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
        paintMaterial();
      }
    },
    options
  );
  picks.addEventListener(
    'pointerout',
    () => {
      hot = undefined;
      paintMaterial();
    },
    options
  );
  palette();
  const observer = new MutationObserver(() => {
    palette();
    paintMaterial();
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
      updateView('instant');
    }
  });
  resize.observe(box);
  return {
    show(next?: Interval) {
      unit = next;
      hot = undefined;
      updateView('flight');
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
