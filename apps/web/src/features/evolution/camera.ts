import type { gsap as Engine } from 'gsap';
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';

import { curve, type Plate, type Vertex } from './layout';

export interface Camera {
  x: number;
  y: number;
  z: number;
}
export interface Move {
  focus?: string;
  anchor?: string;
  restore?: Camera;
  reset?: boolean;
}
interface Point {
  x: number;
  y: number;
}

export function zoomAt(view: Camera, at: Point, z: number) {
  const ratio = z / view.z;
  return { x: at.x - (at.x - view.x) * ratio, y: at.y - (at.y - view.y) * ratio, z };
}

export function fittedCamera(
  width: number,
  height: number,
  plate: Pick<Plate, 'width' | 'height'>
): Camera {
  const z = Math.min(1, width / plate.width, height / plate.height);
  return { x: (width - plate.width * z) / 2, y: (height - plate.height * z) / 2, z };
}

export function useCamera(
  plate: Plate,
  move: Move,
  save: (view: Camera) => void,
  selected: string
) {
  const port = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const box = useRef<SVGRectElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const view = useRef({ x: 0, y: 0, z: 1 });
  const fitted = useRef(false);
  const previous = useRef<{ plate: Plate; move: Move } | null>(null);
  const engine = useRef<typeof Engine | null>(null);
  useEffect(() => {
    let active = true;
    void import('gsap')
      .then(({ gsap }) => {
        if (active) engine.current = gsap;
      })
      .catch(() => {
        engine.current = null;
      });
    return () => {
      active = false;
    };
  }, []);
  function paint() {
    const { x, y, z } = view.current;
    if (!sheet.current || !port.current || !box.current || !percent.current) return;
    sheet.current.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + z + ')';
    percent.current.textContent = Math.round(z * 100) + '%';
    box.current.setAttribute('x', String(-x / z));
    box.current.setAttribute('y', String(-y / z));
    box.current.setAttribute('width', String(port.current.clientWidth / z));
    box.current.setAttribute('height', String(port.current.clientHeight / z));
    // GSAP attaches a circular cache to tween targets. Persist only camera coordinates.
    save({ x, y, z });
  }
  function set(next: Camera, animate = false) {
    fitted.current = false;
    const gsap = engine.current;
    gsap?.killTweensOf(view.current);
    if (animate && gsap && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      gsap.to(view.current, { ...next, duration: 0.32, ease: 'power2.out', onUpdate: paint });
    } else {
      Object.assign(view.current, next);
      paint();
    }
  }
  function center() {
    return { x: (port.current?.clientWidth ?? 0) / 2, y: (port.current?.clientHeight ?? 0) / 2 };
  }
  function focus(row: Vertex, animate = true) {
    const c = center(),
      z = Math.max(1, view.current.z);
    const offset = Math.max(0, Math.min(c.x * 0.45, c.x - (row.width * z) / 2 - 20));
    set({ x: c.x + offset - (row.x + row.width / 2) * z, y: c.y - row.y * z, z }, animate);
  }
  function fit() {
    const c = center();
    set(fittedCamera(c.x * 2, c.y * 2, plate), true);
    fitted.current = true;
  }
  function zoom(factor: number, at = center(), animate = true) {
    const c = center();
    const min = Math.min(0.16, (c.x * 2) / plate.width, (c.y * 2) / plate.height);
    set(zoomAt(view.current, at, Math.max(min, Math.min(1.8, view.current.z * factor))), animate);
  }
  function mapTo(x: number, y: number) {
    const c = center(),
      z = view.current.z;
    set({ x: c.x - x * z, y: c.y - y * z, z }, true);
  }
  const position = useEffectEvent(() => {
    const old = previous.current;
    previous.current = { plate, move };
    const command = old?.move === move ? {} : move;
    const target = plate.byKey.get(command.focus ?? '');
    const key = command.anchor ?? (selected || 'Dinosauria');
    const before = old?.plate.byKey.get(key),
      after = plate.byKey.get(key);
    const { x, y, z } = view.current;
    if (command.restore) set(command.restore);
    else if (target) focus(target, !!old);
    else if (!old || command.reset) {
      const c = center();
      set({ x: Math.max(0, c.x - plate.width / 2), y: c.y - plate.height / 2, z: 1 });
    } else if (fitted.current && !command.anchor) {
      const c = center();
      set(fittedCamera(c.x * 2, c.y * 2, plate));
      fitted.current = true;
    } else if (before && after && old.plate !== plate) {
      const dx = after.x - before.x,
        dy = after.y - before.y;
      if (!command.anchor && selected && dx && !command.restore) focus(after, false);
      else if (dx || dy) set({ x: x - dx * z, y: y - dy * z, z });
      else paint();
      const gsap = engine.current;
      if (
        command.anchor &&
        gsap &&
        sheet.current &&
        matchMedia('(prefers-reduced-motion: no-preference)').matches
      ) {
        for (const element of sheet.current.querySelectorAll<HTMLElement | SVGPathElement>(
          '[data-key]'
        )) {
          const name = element.dataset.key ?? '';
          const prev = old.plate.byKey.get(name);
          const next = plate.byKey.get(name);
          if (!next) continue;
          const timing = { duration: 0.26, ease: 'power2.out', overwrite: true };
          if (!prev) gsap.fromTo(element, { opacity: 0 }, { ...timing, opacity: 1 });
          else if (element instanceof SVGPathElement) {
            const parent = prev.parent;
            if (parent)
              gsap.fromTo(
                element,
                {
                  attr: {
                    d: curve({
                      ...prev,
                      x: prev.x + dx,
                      y: prev.y + dy,
                      parent: { ...parent, x: parent.x + dx, y: parent.y + dy },
                    }),
                  },
                },
                { ...timing, attr: { d: curve(next) } }
              );
          } else
            gsap.fromTo(
              element,
              { x: prev.x + dx - next.x, y: prev.y + dy - next.y },
              { ...timing, x: 0, y: 0 }
            );
        }
      }
    } else paint();
  });
  useLayoutEffect(() => {
    position();
  }, [plate, move]);
  const resized = useEffectEvent(() => {
    const c = center();
    if (fitted.current) {
      set(fittedCamera(c.x * 2, c.y * 2, plate));
      fitted.current = true;
    } else paint();
  });
  const adjust = useEffectEvent(zoom);
  const pan = useEffectEvent((next: Camera) => {
    const c = center();
    // Leave the outermost nodes reachable, but never lose the sheet entirely.
    const x = Math.min(c.x, Math.max(c.x - plate.width * next.z, next.x));
    const y = Math.min(c.y, Math.max(c.y - plate.height * next.z, next.y));
    if (x === view.current.x && y === view.current.y) return false;
    set({ ...next, x, y });
    return true;
  });
  useLayoutEffect(() => {
    const el = port.current;
    const live = view.current;
    if (!el) return;
    const observer = new ResizeObserver(() => resized());
    observer.observe(el);
    const pointers = new Map<number, Point>();
    let dragged = false;
    function local(e: MouseEvent) {
      const rect = el?.getBoundingClientRect();
      return { x: e.clientX - (rect?.left ?? 0), y: e.clientY - (rect?.top ?? 0) };
    }
    const mac = /Mac/.test(navigator.platform);
    let control = false;
    function modifier(event: KeyboardEvent) {
      control = event.ctrlKey;
    }
    function blur() {
      control = false;
      pointers.clear();
    }
    function wheel(e: WheelEvent) {
      // Chromium represents pinch as a pixel wheel with a synthetic Ctrl flag.
      const pinch = mac && e.ctrlKey && !control && e.deltaMode === 0;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? (el?.clientHeight ?? 1) : 1;
      if ((mac ? e.metaKey : e.ctrlKey) || pinch) {
        e.preventDefault();
        adjust(Math.exp(-e.deltaY * unit * 0.008), local(e), false);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const horizontal = e.shiftKey && !e.deltaX;
      const dx = (horizontal ? e.deltaY : e.deltaX) * unit;
      const dy = horizontal ? 0 : e.deltaY * unit;
      if (pan({ ...view.current, x: view.current.x - dx, y: view.current.y - dy }))
        e.preventDefault();
    }
    window.addEventListener('keydown', modifier, true);
    window.addEventListener('keyup', modifier, true);
    window.addEventListener('blur', blur);
    // Safari sends native gesture events instead of Ctrl+wheel for trackpad pinch.
    let scale = 1;
    function gesture(e: Event) {
      if (!('scale' in e) || typeof e.scale !== 'number' || e.scale <= 0) return;
      e.preventDefault();
      if (e.type === 'gesturechange')
        adjust(e.scale / scale, e instanceof MouseEvent ? local(e) : undefined, false);
      scale = e.scale;
    }
    function down(e: PointerEvent) {
      if (e.button !== 0) return;
      if (!pointers.size) dragged = false;
      pointers.set(e.pointerId, local(e));
    }
    function drag(e: PointerEvent) {
      const start = pointers.get(e.pointerId);
      if (!start) return;
      const at = local(e);
      const dx = at.x - start.x,
        dy = at.y - start.y;
      if (!dragged && Math.hypot(dx, dy) < 4) return;
      dragged = true;
      el?.setPointerCapture(e.pointerId);
      const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)?.[1];
      pointers.set(e.pointerId, at);
      if (other) {
        const distance = (p: Point) => Math.max(1, Math.hypot(other.x - p.x, other.y - p.y));
        adjust(
          distance(at) / distance(start),
          { x: (other.x + start.x) / 2, y: (other.y + start.y) / 2 },
          false
        );
        pan({ ...view.current, x: view.current.x + dx / 2, y: view.current.y + dy / 2 });
      } else pan({ ...view.current, x: view.current.x + dx, y: view.current.y + dy });
    }
    function end(e: PointerEvent) {
      pointers.delete(e.pointerId);
    }
    function click(e: MouseEvent) {
      if (dragged && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    function key(e: KeyboardEvent) {
      const offset = {
        ArrowLeft: [60, 0],
        ArrowRight: [-60, 0],
        ArrowUp: [0, 60],
        ArrowDown: [0, -60],
      };
      const dir = Object.entries(offset).find(([name]) => name === e.key)?.[1];
      if (!dir) return;
      e.preventDefault();
      pan({
        ...view.current,
        x: view.current.x + (dir[0] ?? 0),
        y: view.current.y + (dir[1] ?? 0),
      });
    }
    el.addEventListener('gesturestart', gesture, { passive: false });
    el.addEventListener('gesturechange', gesture, { passive: false });
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', drag);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    el.addEventListener('click', click, true);
    el.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', modifier, true);
      window.removeEventListener('keyup', modifier, true);
      window.removeEventListener('blur', blur);
      observer.disconnect();
      engine.current?.killTweensOf(live);
      el.removeEventListener('gesturestart', gesture);
      el.removeEventListener('gesturechange', gesture);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', drag);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      el.removeEventListener('click', click, true);
      el.removeEventListener('keydown', key);
    };
  }, []);
  return { port, sheet, box, percent, fit, zoom, focus, mapTo };
}
