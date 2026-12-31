'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';

import type { Interval, PaleoLanguage, PeriodsData } from '@dinowiki/contracts';

import { Link } from '@/i18n/navigation';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { createDiagram } from './diagram';
import { styles } from './styles';

interface PeriodsProps {
  locale: PaleoLanguage;
}
export function Periods({ locale }: PeriodsProps) {
  const query = useQuery(paleoQueries.periods(locale));
  const t = useTranslations('Periods');
  if (query.data) return <Atlas data={query.data} locale={locale} />;
  if (query.isError)
    return (
      <div role="alert">
        {t('error')} <button onClick={() => void query.refetch()}>{t('retry')}</button>
      </div>
    );
  return <p role="status">{t('loading')}</p>;
}

function ancestors(units: Interval[], unit?: Interval) {
  const chain: Interval[] = [];
  let id = unit?.parent;
  while (id) {
    const parent = units.find((x) => x.id === id);
    if (!parent) break;
    chain.unshift(parent);
    id = parent.parent;
  }
  return chain;
}
interface AtlasProps extends PeriodsProps {
  data: PeriodsData;
}
function Atlas({ data, locale }: AtlasProps) {
  const { units } = data;
  const t = useTranslations('Periods');
  const [id, setId] = useState('');
  const unit = units.find((x) => x.id === id);
  const intro = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const engine = useRef<ReturnType<typeof createDiagram> | null>(null);
  const parents = ancestors(units, unit);
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format;
  function select(key: string) {
    const url = new URL(location.href);
    url.hash = key ? 'layer=' + encodeURIComponent(key) : '';
    if (url.href !== location.href) history.pushState(null, '', url);
    setId(key);
    heading.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!box.current) return;
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format;
    const diagram = createDiagram(
      box.current,
      units,
      (u) =>
        u.name +
        ', ' +
        t(u.kind) +
        ', ' +
        format(u.older) +
        '–' +
        format(u.younger) +
        ' ' +
        t('age'),
      format,
      select
    );
    engine.current = diagram;
    function restore() {
      setId(new URLSearchParams(location.hash.slice(1)).get('layer') ?? '');
    }
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
    restore();
    return () => {
      diagram.destroy();
      window.removeEventListener('popstate', restore);
      window.removeEventListener('hashchange', restore);
    };
  }, [units, locale, t]);
  useLayoutEffect(() => {
    engine.current?.show(unit);
  }, [unit, units, locale, t]);

  useLayoutEffect(() => {
    const live = intro.current;
    if (!live) return;
    const copy = live;
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format;
    let width = 0;
    function measure() {
      width = copy.getBoundingClientRect().width;
      if (!matchMedia('(max-width:780px)').matches || !width) {
        copy.style.removeProperty('--copy-height');
        return;
      }
      const ghost = copy.cloneNode(true);
      if (!(ghost instanceof HTMLElement)) return;
      ghost.inert = true;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      Object.assign(ghost.style, {
        width: width + 'px',
        minHeight: '0',
        visibility: 'hidden',
        position: 'absolute',
        top: '0',
        left: '0',
      });
      const title = ghost.querySelector('h1'),
        range = ghost.querySelector('.b-range'),
        note = ghost.querySelector('.b-note'),
        direct = ghost.querySelector('.b-direct'),
        trail = ghost.querySelector('nav');
      if (!title || !range || !note || !direct || !trail) return;
      copy.after(ghost);
      let height = 0;
      for (const u of [undefined, ...units]) {
        title.textContent = u?.name ?? t('overview');
        range.textContent = u
          ? format(u.older) + '–' + format(u.younger) + ' ' + t('age')
          : t('eraLong');
        if (u) {
          const small = document.createElement('small');
          small.textContent = t('duration', { years: format(u.older - u.younger) });
          range.append(small);
        }
        note.textContent = intervalNote(u, data, t);
        direct.textContent = instruction(u, t);
        trail.textContent = u
          ? [t('era'), ...ancestors(units, u).map((x) => x.name), t(u.kind)].join(' / ')
          : t('title');
        height = Math.max(height, ghost.getBoundingClientRect().height);
      }
      ghost.remove();
      copy.style.setProperty('--copy-height', Math.ceil(height) + 'px');
    }
    const observer = new ResizeObserver(() => {
      if (copy.getBoundingClientRect().width !== width) measure();
    });
    observer.observe(copy);
    measure();
    void document.fonts.ready.then(() => {
      if (copy.isConnected) measure();
    });
    return () => observer.disconnect();
  }, [units, data, t, locale]);
  const note = intervalNote(unit, data, t);
  return (
    <div className={styles.atlas} id="b-atlas" data-current={unit?.id ?? ''}>
      <div className="b-exhibit">
        <article ref={intro} className="b-copy">
          <Breadcrumbs
            id="b-trail"
            label={t('position')}
            items={
              unit
                ? [{ id: '', name: t('era') }, ...parents].map((x) => ({
                    value: x.id,
                    label: x.name,
                  }))
                : []
            }
            onSelect={select}
            current={unit ? t(unit.kind) : t('title')}
          />
          <h1 id="b-heading" tabIndex={-1} ref={heading} aria-live="polite">
            {unit?.name ?? t('overview')}
          </h1>
          <p className="b-range">
            {unit ? (
              <>
                {fmt(unit.older)}–{fmt(unit.younger)} {t('age')}
                <small>{t('duration', { years: fmt(unit.older - unit.younger) })}</small>
              </>
            ) : (
              t('eraLong')
            )}
          </p>
          <p className="b-note">
            <ScientificText text={note} data={data} id={id} />
          </p>
          <span className="b-direct">{instruction(unit, t)}</span>
        </article>
        <figure className="b-plate" aria-label={t('title')}>
          <div className="b-plate-top">
            <span>{unit?.kind === 'stage' ? parents.at(-1)?.name : (unit?.name ?? t('era'))}</span>
            <span>{t('age')}</span>
          </div>
          <div id="b-diagram" ref={box} />
          <figcaption>{t('caption')}</figcaption>
        </figure>
      </div>
      <div hidden={!unit}>
        <Details data={data} id={unit?.id ?? ''} parents={parents} select={select} />
      </div>
    </div>
  );
}
interface DetailsProps {
  data: PeriodsData;
  id: string;
  parents: Interval[];
  select: (id: string) => void;
}
function clean(s: string) {
  return s.trim().toLowerCase().replaceAll('ё', 'е');
}
function Details({ data, id, parents, select }: DetailsProps) {
  const t = useTranslations('Periods');
  const events = data.events.filter((x) => x.ids.includes(id));
  const ancestor = parents.findLast((u) => data.events.some((x) => x.ids.includes(u.id)));
  const all = data.genera.filter((x) => x.records[id]);
  return (
    <div id="b-details">
      <details>
        <summary>
          <span>{t('events')}</span>
        </summary>
        <div className="b-inside">
          {events.length ? (
            events.map((e) => (
              <article key={e.url} className="b-event">
                <h3>{e.title}</h3>
                <p>
                  <ScientificText text={e.body} data={data} id={id} />
                </p>
                <a href={e.url} target="_blank" rel="noreferrer">
                  {e.source} ↗
                </a>
              </article>
            ))
          ) : (
            <p className="b-evidence">
              {t('missing')}{' '}
              {ancestor && (
                <button className="b-link" onClick={() => select(ancestor.id)}>
                  {ancestor.name}
                </button>
              )}
            </p>
          )}
        </div>
      </details>
      <details>
        <summary>
          <span>{t('fauna')}</span>
          <small>{t('counts', { n: all.length })}</small>
        </summary>
        <Fauna key={id} all={all} id={id} />
      </details>
    </div>
  );
}

type Translate = ReturnType<typeof useTranslations<'Periods'>>;
function instruction(unit: Interval | undefined, t: Translate) {
  return !unit
    ? t('choosePeriod')
    : unit.kind === 'period'
      ? t('chooseEpoch')
      : unit.kind === 'epoch'
        ? t('chooseStage')
        : t('adjacent');
}
function intervalNote(unit: Interval | undefined, data: PeriodsData, t: Translate) {
  if (!unit) return t('intro');
  if (unit.note) return unit.note;
  const children = data.units.filter((x) => x.parent === unit.id);
  return children.length
    ? t('subdivisions', { names: children.map((x) => x.name).join(', ') })
    : data.genera.some((x) => x.records[unit.id])
      ? t('assigned')
      : t('none');
}

interface ScientificTextProps {
  text: string;
  data: PeriodsData;
  id: string;
}
function ScientificText({ text, data, id }: ScientificTextProps) {
  return (
    <>
      {text.split(/(\b[A-Z][a-z]+\b)/g).map((part, i) => {
        const genus = data.genera.find((x) => x.name === part);
        if (!genus && !['Montsechia', 'Thalattoarchon'].includes(part)) return part;
        return genus?.records[id] ? (
          <Link key={i} href={'/catalog/' + part} prefetch={false}>
            <i lang="la">{part}</i>
          </Link>
        ) : (
          <i key={i} lang="la">
            {part}
          </i>
        );
      })}
    </>
  );
}

interface FaunaProps {
  all: PeriodsData['genera'];
  id: string;
}
function Fauna({ all, id }: FaunaProps) {
  const t = useTranslations('Periods');
  const [limit, setLimit] = useState(8);
  const [filter, setFilter] = useState('');
  const matches = all.filter((x) =>
    [x.name, x.displayName].some((n) => clean(n).includes(clean(filter)))
  );
  return (
    <div className="b-inside">
      <p className="b-evidence">{t('evidence')}</p>
      {all.length > 0 && (
        <input
          className="b-filter"
          type="search"
          aria-label={t('filter')}
          placeholder={t('filter')}
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setLimit(8);
          }}
        />
      )}
      <div id="b-results">
        {matches.slice(0, limit).map((g) => (
          <Link
            className="b-row"
            prefetch={false}
            key={g.name}
            href={'/catalog/' + encodeURIComponent(g.name)}
          >
            <em lang="la">{g.name}</em>
            <span>{t('records', { n: g.records[id] ?? 0 })} →</span>
          </Link>
        ))}
        {!matches.length && (
          <p role="status" className="b-evidence">
            {all.length ? t('empty') : t('none')}
          </p>
        )}
        {limit < matches.length && (
          <button
            className="b-more"
            onClick={() => {
              setLimit(limit + 24);
              requestAnimationFrame(() =>
                document.querySelectorAll<HTMLElement>('#b-results .b-row')[limit]?.focus()
              );
            }}
          >
            {t('more', { n: Math.min(24, matches.length - limit) })} ↓
          </button>
        )}
      </div>
    </div>
  );
}
