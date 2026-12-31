import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useId, useLayoutEffect, useRef } from 'react';

import { RetryButton } from '@/shared/components/ui/retry-button';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { GenusHero } from './hero';
import { Kinship } from './kinship';
import type { RecordData } from './model';
import { usePanelMotion } from './motion';
import { navigate, tabs, useSection } from './navigation';
import { FindList, Overview, SpeciesList } from './records';
import { formatReference } from './references';
import { Sources } from './sources';
import { styles } from './styles';
import { StageScale } from './time';

type AtlasProps = Pick<RecordData, 'data' | 'locale'>;
export function Atlas({ data, locale }: AtlasProps) {
  const id = useId();
  const t = useTranslations('Genus');
  const catalog = useTranslations('Catalog');
  const { tab, params } = useSection();
  const base = useQuery(paleoQueries.context(data.genus, locale));
  const stage = params.get('stage') ?? '';
  const outside = !!stage && !!base.data && !base.data.stages.some((item) => item.key === stage);
  const extra = useQuery({
    ...paleoQueries.context(data.genus, locale, stage),
    enabled: outside,
  });
  const context = outside && extra.data ? extra : base;
  const vocab = useQuery(paleoQueries.vocabulary(locale));
  const record = { data, locale, vocabulary: vocab.data, context: context.data };
  const references = data.references.map(formatReference).filter((source) => source !== undefined);
  const panel = useRef<HTMLDivElement>(null);
  const target = params.get('species');
  usePanelMotion(panel, tab);
  useLayoutEffect(() => {
    if (!target) return;
    const row = Array.from(
      panel.current?.querySelectorAll<HTMLElement>('[data-species]') ?? []
    ).find((node) => node.dataset.species === target);
    row?.focus({ preventScroll: true });
    row?.scrollIntoView?.({ block: 'center' });
  }, [target, tab, context.data]);
  return (
    <div className={styles.atlas}>
      <GenusHero {...record} />
      <div role="tablist" aria-label={t('tabs')} className={styles.tabs}>
        {tabs.map((key, index) => (
          <button
            type="button"
            key={key}
            role="tab"
            id={id + '-tab-' + key}
            aria-selected={tab === key}
            aria-controls={id + '-panel'}
            tabIndex={key === tab ? 0 : -1}
            onClick={() => {
              if (key !== tab) navigate(key);
            }}
            onKeyDown={(event) => {
              const next = {
                ArrowLeft: (index + tabs.length - 1) % tabs.length,
                ArrowRight: (index + 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1,
              };
              const key = event.key;
              if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End') {
                event.preventDefault();
                document
                  .getElementById(id + '-tab-' + tabs[next[key]])
                  ?.focus({ preventScroll: true });
              }
            }}
          >
            {t(key)}
          </button>
        ))}
      </div>
      {[base, vocab, ...(outside ? [extra] : [])].map(
        (query, index) =>
          query.isError && (
            <p key={index} role="alert">
              {t('contextError')}{' '}
              <RetryButton onRetry={() => void query.refetch()}>{catalog('retry')}</RetryButton>
            </p>
          )
      )}
      {(base.isPending || (outside && extra.isPending)) && (
        <p role="status">{catalog('loading')}</p>
      )}
      <div
        ref={panel}
        tabIndex={0}
        role="tabpanel"
        aria-labelledby={id + '-tab-' + tab}
        id={id + '-panel'}
        data-panel={tab}
        className={styles.panel}
      >
        {tab === 'overview' && <Overview {...record} count={references.length} />}
        {tab === 'time' && <StageScale {...record} />}
        {tab === 'taxonomy' && <Kinship {...record} />}
        {tab === 'species' && <SpeciesList {...record} />}
        {tab === 'finds' && <FindList {...record} />}
        {tab === 'sources' && <Sources data={data} locale={locale} references={references} />}
      </div>
    </div>
  );
}
