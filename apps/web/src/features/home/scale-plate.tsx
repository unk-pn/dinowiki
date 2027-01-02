import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from 'react';

import type { NumericRange } from '@dinowiki/contracts';

import { GenusImage } from '@/shared/components/paleo/genus-image';
import { Button } from '@/shared/components/ui/button';
import type { GenusImagery } from '@/shared/lib/genus-imagery';

import { scaleLayout } from './scale-layout';
import { styles as s } from './styles';

interface ScalePlateProps {
  pending: boolean;
  work: GenusImagery;
  length: NumericRange | null | undefined;
  label: string | null;
}

export function ScalePlate({ work, length, label, pending }: ScalePlateProps) {
  const t = useTranslations('Home');
  const catalog = useTranslations('Catalog');
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(false);
  const [point, setPoint] = useState(() => {
    switch (work.species) {
      case 'Tyrannosaurus rex':
        return { x: 0.92, y: 0.17 };
      case 'Acrocanthosaurus atokensis':
        return { x: 0.065, y: 0.155 };
      case 'Adasaurus mongoliensis':
        return { x: 0.082, y: 0.11 };
      case 'Achelousaurus horneri':
        return { x: 0.106, y: 0.446 };
      case 'Spinosaurus aegyptiacus':
        return { x: 0.069, y: 0.335 };
      case 'Brachiosaurus altithorax':
        return { x: 0.05, y: 0.06 };
      default:
        return { x: 0.25, y: 0.35 };
    }
  });
  const svg = useRef<SVGSVGElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [viewport, setViewport] = useState({ width: 1100, height: 340 });
  const max = length?.max;
  useEffect(() => {
    const node = svg.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 50 && height > 50) setViewport({ width, height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [max]);
  if (!length || !max)
    return (
      <div className={s.diagram}>
        <GenusImage work={work} size="lightbox" />
        {!pending && <p>{t('noLength')}</p>}
      </div>
    );
  if (failed) return <p role="status">{catalog('imageUnavailable')}</p>;
  const {
    baseline,
    unit,
    span,
    origin,
    narrow,
    animalWidth: width,
    animalHeight: height,
    image,
  } = scaleLayout(work, max, viewport.width, viewport.height);
  const human = (unit * 1.7) / 100.1;
  const radius = Math.min(97, Math.max(41, viewport.width * 0.105), baseline / 2 - 2);
  const x = point.x * width;
  const y = baseline - height + point.y * height;
  const cx = Math.max(radius + 3 - origin, Math.min(x, viewport.width - origin - radius - 3));
  const cy = Math.max(radius + 3, Math.min(y, baseline - radius));
  const factor = max < 6 ? 3.5 : 2.2;
  const src = work.variants.at(-1)?.src;
  function move(clientX: number, clientY: number) {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return;
    const pos = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    setPoint({
      x: clamp((pos.x - origin) / width),
      y: clamp((pos.y - baseline + height) / height),
    });
  }
  function drag(event: PointerEvent<SVGSVGElement>) {
    if (!active) return;
    if (event.type === 'pointerdown') event.currentTarget.setPointerCapture(event.pointerId);
    move(event.clientX, event.clientY);
  }
  function navigate(event: KeyboardEvent<SVGSVGElement>) {
    if (!active) return;
    if (event.key === 'Escape') {
      setActive(false);
      button.current?.focus();
      return;
    }
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
    const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
    if (dx || dy) {
      event.preventDefault();
      setPoint({ x: clamp(point.x + dx * 0.05), y: clamp(point.y + dy * 0.08) });
    }
  }
  function toggleLens() {
    setActive(!active);
    if (!active) svg.current?.focus({ preventScroll: true });
  }
  return (
    <figure className={s.diagram}>
      <div>
        <strong>
          <span>{t('length')}</span>
          {label}
        </strong>
        <Button
          ref={button}
          variant="outline"
          type="button"
          aria-pressed={active}
          onClick={toggleLens}
        >
          <Search aria-hidden="true" />
          {t('loupe')}
        </Button>
      </div>
      <svg
        ref={svg}
        role="img"
        aria-label={work.species + ' · ' + t('note')}
        aria-describedby={id + '-help'}
        tabIndex={active ? 0 : -1}
        onPointerDown={drag}
        onPointerMove={drag}
        onKeyDown={navigate}
        style={{ touchAction: active ? 'none' : 'auto' }}
        viewBox={[0, 0, viewport.width, viewport.height].join(' ')}
      >
        <g transform={`translate(${origin} 0)`}>
          <defs>
            <clipPath id={id + '-floor'}>
              <rect x={-2} width={width + 4} height={baseline} />
            </clipPath>
            <clipPath id={id}>
              <circle cx={cx} cy={cy} r={radius} />
            </clipPath>
            <image
              id={id + '-animal'}
              href={src}
              {...image}
              filter="url(#home-paper)"
              onError={() => setFailed(true)}
            />
          </defs>
          <path
            d="M12.4 0C9.4 0 7.5 1.6 7.1 4.1c-.4 2.4.3 5.3 1.7 7.1l-.1 2.2-2.6 1.8c-2.5 1.8-3.1 6.4-3 10.1l.5 9.5-.8 10.4-1.6 7.4 1.1 3.2 1.6.1 1-3.3 1.2-1.8-.3-3.1 1.1-9.1.7-5.3.8 7.4c-1 3.3-2.7 6.2-2.6 10l.9 13.8-1 8.6.3 8.9-.3 11.6-1.4 2.2-.4 3.2.8 1.1h7.6l.4-1.5-2-2.8.1-4.1 2.6-16.5 2.2-13.6 1.6 9.6 3.1 13 1.3 9.9-.6 3 .6 2.1 3.3.5h6l.8-.9-.6-1.5-5.1-2.6-.7-6.9-.7-11.9-2.5-10.7-1.3-13.4-1.2-7.5-1.8-4.9.9-6.8.5-5.8.1-5.4-1.7-5.7-3.2-2.8.2-2.4 1.9-.2.5-.9-.2-1 1-.7.1-1 1.3-.6-1.4-2.1-.4-2.9C17 1.4 15.1 0 12.4 0Z"
            transform={`translate(${-0.85 * unit - 12 * human} ${baseline - 1.7 * unit}) scale(${human})`}
            fill="currentColor"
          />
          <g className={s.guides}>
            {Array.from({ length: span / 4 + 1 }, (_, i) => (
              <path
                key={i}
                d={`M${4 * i * unit} ${Math.max(14, viewport.height * 0.105)}V${baseline}`}
              />
            ))}
          </g>
          <use clipPath={'url(#' + id + '-floor)'} href={'#' + id + '-animal'} />
          <g className={s.axis} transform={`translate(0 ${baseline})`}>
            <path d={`M${-1.1 * unit} 0H${span * unit}`} />
            {Array.from({ length: span * 2 + 1 }, (_, i) => {
              const m = i / 2;
              const labelled = m % (narrow ? 4 : 2) === 0;
              return (
                <g key={i} transform={`translate(${m * unit} 0)`}>
                  <path d={labelled ? 'M0 0v9' : i % 2 === 0 ? 'M0 0v5' : 'M0 0v3'} />
                  {labelled && (
                    <text y={narrow ? 23 : 26} textAnchor={m === span ? 'end' : 'middle'}>
                      {m === span ? t('metres', { value: m }) : m}
                    </text>
                  )}
                </g>
              );
            })}
            <path className={s.range} d={`M${length.min * unit} 1.5H${width}`} />
            <path className={s.ends} d={`M${length.min * unit} -4v9M${width} -4v9`} />
          </g>
          {active && (
            <g clipPath={'url(#' + id + ')'}>
              <circle cx={cx} cy={cy} r={radius} fill="var(--background)" />
              <use
                href={'#' + id + '-animal'}
                transform={`translate(${cx} ${cy}) scale(${factor}) translate(${-x} ${-y})`}
              />
              <circle
                cx={cx}
                cy={cy}
                r={radius - 1}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="1.5"
              />
            </g>
          )}
        </g>
      </svg>
      <figcaption id={id + '-help'}>{active ? t('help') : t('note')}</figcaption>
    </figure>
  );
}
function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}
