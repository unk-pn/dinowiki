'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';

import type { PaleoLanguage, PeriodsData } from '@dinowiki/contracts';

import { Breadcrumbs } from '@/shared/components/ui/breadcrumbs';
import { PageLoading } from '@/shared/components/ui/page-loading';
import { RetryButton } from '@/shared/components/ui/retry-button';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { Details } from './details';
import { createDiagram } from './diagram';
import { ancestors, instruction, intervalNote, useIntroHeight } from './intro';
import { ScientificText } from './scientific-text';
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
        {t('error')} <RetryButton onRetry={() => void query.refetch()}>{t('retry')}</RetryButton>
      </div>
    );
  return <PageLoading label={t('loading')} />;
}

interface AtlasProps extends PeriodsProps {
  data: PeriodsData;
}

function Atlas({ data, locale }: AtlasProps) {
  const { units } = data;
  const t = useTranslations('Periods');
  const [selection, setSelection] = useState<string | null>(null);
  const id = selection ?? '';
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
    setSelection(key);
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
    let entryFrame = 0;
    function restore() {
      cancelAnimationFrame(entryFrame);
      const hash = new URLSearchParams(location.hash.slice(1));
      const key = hash.get('layer') ?? '';
      if (hash.get('from') !== 'genus' || !units.some((interval) => interval.id === key)) {
        setSelection(key);
        return;
      }

      // Paint the overview before zooming. Keep the intent until the mounted
      // diagram can use it, even when React repeats the layout effects.
      const source = location.href;
      function enterInterval() {
        if (location.href !== source) return;
        const url = new URL(source);
        url.hash = 'layer=' + encodeURIComponent(key);
        history.replaceState(history.state, '', url);
        setSelection(key);
      }
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        enterInterval();
        return;
      }
      setSelection('');
      entryFrame = requestAnimationFrame(() => {
        entryFrame = requestAnimationFrame(enterInterval);
      });
    }
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
    restore();
    return () => {
      cancelAnimationFrame(entryFrame);
      diagram.destroy();
      window.removeEventListener('popstate', restore);
      window.removeEventListener('hashchange', restore);
    };
  }, [units, locale, t]);
  useLayoutEffect(() => {
    if (selection !== null) engine.current?.show(unit);
  }, [selection, unit, units, locale, t]);

  useIntroHeight(intro, data, locale);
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
