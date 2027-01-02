import { sheetTransform } from './sheet-transform';
import { advance, settle, spring } from './spring';

export function createMotion(root: HTMLElement, initial: number, onPick: (index: number) => void) {
  const events = new AbortController();
  const { signal } = events;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hoverable = matchMedia('(any-hover: hover)');
  const tabs = root.querySelector('[role=tablist]');
  const markerElement = root.querySelector<HTMLElement>('[data-marker]');
  if (!tabs || !markerElement) throw new Error('Missing credits navigation');
  const marker = markerElement;
  const panels = root.querySelectorAll<HTMLElement>('[role=tabpanel]');
  const sheets = Array.from(tabs.querySelectorAll('button'), (tab, i) => {
    const paper = root.querySelector<SVGGElement>('[data-paper="' + i + '"]');
    const hit = root.querySelector<SVGPathElement>('[data-leaf="' + i + '"]');
    if (!paper || !hit) throw new Error('Missing credit sheet');
    return {
      tab,
      paper,
      hit,
      lift: spring(Number(i === initial)),
      hover: spring(),
      pressure: spring(),
    };
  });
  const indicator = spring(initial);
  const fields = [
    ...sheets.flatMap(({ lift, hover, pressure }) => [lift, hover, pressure]),
    indicator,
  ];
  let active = initial;
  let flight: Animation | undefined;
  let frame = 0,
    last = 0,
    timer = 0;
  let step = tabs.getBoundingClientRect().height / sheets.length;
  function render() {
    sheets.forEach(({ paper, lift, hover, pressure }, i) => {
      const s = lift.position,
        h = hover.position,
        p = pressure.position;
      const space = (sheets[i - 1]?.lift.position ?? 0) - (sheets[i + 1]?.lift.position ?? 0);
      paper.style.setProperty('--lv-trace', (Math.max(0, 1 - s) * 0.64).toFixed(3));
      paper.setAttribute('transform', sheetTransform(s, space, h, p));
    });
    marker.style.transform = 'translateY(' + (indicator.position * step).toFixed(3) + 'px)';
  }
  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }
  function snap() {
    stop();
    fields.forEach(settle);
    render();
  }
  function tick() {
    const now = performance.now();
    const seconds = Math.max(0, Math.min(0.55, (now - last) / 1000));
    last = now;
    let moving = false;
    for (const field of fields) {
      if (advance(field, seconds, field === indicator ? 18 : 20)) moving = true;
    }
    render();
    if (moving) frame = requestAnimationFrame(tick);
    else stop();
  }
  function move() {
    root.toggleAttribute('data-motion', true);
    // Respect styles that disable transitions as well as the OS preference.
    if (reduced.matches || getComputedStyle(marker).transitionProperty === 'none') {
      snap();
      return false;
    }
    const now = performance.now();
    if (!frame || now - last > 90) last = now;
    clearTimeout(timer);
    // A backgrounded tab may stop delivering frames.
    timer = window.setTimeout(snap, 500);
    if (!frame) frame = requestAnimationFrame(tick);
    return true;
  }
  function select(index: number, animate: boolean) {
    if (!animate) root.removeAttribute('data-motion');
    flight?.cancel();
    const direction = active > index ? -1 : 1;
    active = index;
    indicator.goal = index;
    sheets.forEach(({ paper, lift }, i) => {
      lift.goal = Number(index === i);
      paper.toggleAttribute('data-picked', i === index);
    });
    const panel = panels[index];
    if (!animate) return snap();
    if (!move()) return;
    flight = panel?.animate?.(
      [
        { opacity: 0.42, transform: 'translateY(' + direction * 5 + 'px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 225, easing: 'cubic-bezier(.16,.76,.26,1)' }
    );
  }
  sheets.forEach(({ tab, paper, hit, hover, pressure }, i) => {
    hit.addEventListener(
      'click',
      () => {
        tab.focus({ preventScroll: true });
        onPick(i);
      },
      { signal }
    );
    for (const el of [tab, hit]) {
      let pressed = 0;
      function release(event: Event) {
        pressure.goal = 0;
        if (
          event.type === 'pointerup' &&
          pressed &&
          performance.now() - pressed < 115 &&
          !reduced.matches
        )
          pressure.velocity += 32;
        pressed = 0;
        move();
      }
      el.addEventListener(
        'pointerenter',
        (event) => {
          if (
            !(event instanceof PointerEvent) ||
            event.pointerType === 'touch' ||
            !hoverable.matches
          )
            return;
          hover.goal = 1;
          paper.toggleAttribute('data-preview', true);
          move();
        },
        { signal }
      );
      el.addEventListener(
        'pointerleave',
        (event) => {
          hover.goal = 0;
          paper.removeAttribute('data-preview');
          release(event);
        },
        { signal }
      );
      el.addEventListener(
        'pointerdown',
        (event) => {
          if (!(event instanceof PointerEvent) || event.button !== 0) return;
          pressed = performance.now();
          pressure.goal = 1;
          move();
        },
        { signal }
      );
      el.addEventListener('pointerup', release, { signal });
      el.addEventListener('pointercancel', release, { signal });
    }
  });
  const observer = new ResizeObserver(([entry]) => {
    if (entry) {
      step = entry.contentRect.height / sheets.length;
      render();
    }
  });
  observer.observe(tabs);
  reduced.addEventListener(
    'change',
    () => {
      if (reduced.matches) {
        flight?.cancel();
        snap();
      }
    },
    { signal }
  );
  select(initial, false);
  return {
    select,
    dispose() {
      stop();
      flight?.cancel();
      observer.disconnect();
      events.abort();
    },
  };
}
