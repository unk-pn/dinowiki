import { ChevronDown, Crosshair, Maximize, Minus, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

import type { Branch } from '@dinowiki/contracts';

import { type Camera, type Move, useCamera } from './camera';
import { curve, layout, type Vertex } from './layout';
import { styles as s } from './styles';

interface TreeProps {
  branches: Map<string, Branch>;
  selected: string[];
  route: string[];
  genusFocus: string | null;
  opened: Set<string>;
  locate: () => void;
  move: Move;
  save: (camera: Camera) => void;
  select: (row: Vertex) => void;
  toggle: (row: Vertex) => void;
  toggleGenera: (row: Vertex) => void;
  inspector: ReactNode;
}

export function Tree(props: TreeProps) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ width: 0, sans: 'sans-serif', serif: 'Georgia' });
  useLayoutEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    let active = true;
    function measure() {
      if (!el?.clientWidth || !active) return;
      const style = getComputedStyle(el);
      resize({
        width: el.clientWidth,
        sans: style.fontFamily,
        serif: style.getPropertyValue('--font-serif') || 'Georgia',
      });
    }
    let width = 0;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== width) {
        width = el.clientWidth;
        measure();
      }
    });
    observer.observe(el);
    measure();
    void document.fonts.ready.then(measure);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, []);
  return (
    <div ref={wrapper} className={s.tree}>
      {size.width > 0 ? <MeasuredTree {...props} size={size} /> : <div className={s.port} />}
    </div>
  );
}
interface MeasuredTreeProps extends TreeProps {
  size: { width: number; sans: string; serif: string };
}
function MeasuredTree({
  branches,
  selected,
  route,
  genusFocus,
  opened,
  locate,
  move,
  save,
  toggle,
  toggleGenera,
  select,
  inspector,
  size,
}: MeasuredTreeProps) {
  const t = useTranslations('Evolution');
  const ctx =
    typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  const small = size.width < 620;
  const plate = layout(
    branches,
    size.width,
    (node) => {
      if (!ctx) return 160;
      ctx.font =
        node.kind === 'genus'
          ? 'italic 500 ' + (small ? 18 : 21) + 'px ' + size.serif
          : '550 ' + (small ? 14 : 17) + 'px ' + size.sans;
      return Math.ceil(ctx.measureText(node.key).width) + 9 + (node.dispute ? 12 : 0);
    },
    opened,
    route,
    genusFocus
  );
  const key = selected.at(-1) ?? '';
  const current = plate.byKey.get(key);
  const path = new Set(selected);
  const { port, sheet, box, percent, fit, zoom, focus, mapTo } = useCamera(plate, move, save, key);
  const lines = plate.rows
    .slice(1)
    .sort((a, b) => Number(path.has(a.node.key)) - Number(path.has(b.node.key)))
    .map((row) => (
      <path
        data-key={row.node.key}
        key={row.node.key}
        d={curve(row)}
        data-active={path.has(row.node.key)}
      />
    ));
  return (
    <div>
      <div className={s.strip}>
        <button aria-label={t('out')} onClick={() => zoom(0.8)}>
          <Minus size={16} />
        </button>
        <span ref={percent}>100%</span>
        <button aria-label={t('in')} onClick={() => zoom(1.25)}>
          <Plus size={16} />
        </button>
        <button aria-label={t('fit')} onClick={fit}>
          <Maximize size={15} />
          <span>{t('fit')}</span>
        </button>
        {key && (
          <button aria-label={t('locate')} onClick={() => (current ? focus(current) : locate())}>
            <Crosshair size={16} />
            <span>{t('locate')}</span>
          </button>
        )}
        <small>{t('drag')}</small>
        <button
          className={s.map}
          aria-label={t('map')}
          onClick={(e) => {
            const svg = e.currentTarget.querySelector('svg');
            const matrix = svg?.getScreenCTM();
            if (!matrix || !e.detail) {
              port.current?.focus();
              return;
            }
            const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
            mapTo(p.x, p.y);
          }}
        >
          <svg
            viewBox={'0 0 ' + plate.width + ' ' + plate.height}
            preserveAspectRatio="none"
            aria-hidden
          >
            {lines}
            <rect ref={box} />
          </svg>
        </button>
      </div>
      {key && (
        <a href="#taxon" className="sr-only focus:not-sr-only">
          {t('details')}
        </a>
      )}
      <div
        className={s.port}
        style={{ maxHeight: Math.max(270, plate.height + 5) }}
        ref={port}
        tabIndex={0}
        role="region"
        aria-label={t('tree')}
      >
        <div className={s.sheet} ref={sheet} style={{ width: plate.width, height: plate.height }}>
          <svg width={plate.width} height={plate.height} aria-hidden>
            {lines}
          </svg>
          {plate.rows.map((row) => (
            <div
              key={row.node.key}
              data-key={row.node.key}
              className={s.vertex}
              style={{ left: row.x, top: row.y }}
              data-active={path.has(row.node.key)}
              onFocus={(e) => {
                if (!e.target.matches(':focus-visible')) return;
                const bounds = port.current?.getBoundingClientRect();
                const rect = e.target.getBoundingClientRect();
                if (
                  bounds &&
                  (rect.left < bounds.left ||
                    rect.right > bounds.right ||
                    rect.top < bounds.top ||
                    rect.bottom > bounds.bottom)
                )
                  focus(row, false);
              }}
            >
              {row.node.kind === 'clade' ? (
                <button
                  className={s.dot}
                  aria-expanded={row.open}
                  aria-label={t(row.open ? 'collapse' : 'expand', { name: row.node.key })}
                  onClick={() => toggle(row)}
                />
              ) : (
                <span className={s.pin} />
              )}
              <button
                id={'taxon-' + row.node.key}
                className={s.label}
                data-kind={row.node.kind}
                aria-pressed={current === row}
                onClick={() => select(row)}
                lang="la"
              >
                {row.node.key}
                {row.node.dispute && <sup>*</sup>}
              </button>
              {row.genera > 0 && (
                <button
                  className={s.moreGenera}
                  aria-expanded={row.omitted === 0}
                  aria-describedby={'taxon-' + row.node.key}
                  onClick={() => toggleGenera(row)}
                >
                  {row.omitted
                    ? t('moreGenera', { count: row.omitted })
                    : t('hideGenera', { count: row.genera })}
                  <ChevronDown size={12} aria-hidden />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      {inspector}
    </div>
  );
}
