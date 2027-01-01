import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { RetryButton } from '@/shared/components/ui/retry-button';
import { TextLink } from '@/shared/components/ui/text-link';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import type { RecordData } from './model';
import { usePanelMotion } from './motion';
import { navigate, useSection } from './navigation';
import type { formatReference } from './references';
import { styles } from './styles';
interface SourcesProps extends Pick<RecordData, 'data' | 'locale'> {
  references: NonNullable<ReturnType<typeof formatReference>>[];
}
export function Sources({ data, locale, references }: SourcesProps) {
  const t = useTranslations('Genus');
  const catalog = useTranslations('Catalog');
  const { params } = useSection();
  const open = params.get('papers') === 'all';
  const remaining = references.length - 3;
  const ref = useRef<HTMLOListElement>(null);
  usePanelMotion(ref, String(open));
  const [show, setShow] = useState(false);
  const original = useQuery({ ...paleoQueries.genus(data.genus, 'en'), enabled: show });
  const metadata = useQuery(paleoQueries.metadata(locale));
  const source = metadata.data;
  return (
    <div className={styles.editorial}>
      <section>
        {references.length ? (
          <>
            <h2>
              {t('papers')} <small>{references.length}</small>
            </h2>
            <ol ref={ref} className={styles.papers} data-folded={!open && remaining > 0}>
              {references.map((item, index) => (
                <li key={item.id} inert={!open && index >= 3}>
                  <Citation item={item} />
                </li>
              ))}
            </ol>
            {remaining > 0 && (
              <button
                className={styles.expand}
                aria-expanded={open}
                onClick={() => navigate('sources', { papers: open ? '' : 'all' }, true)}
              >
                {open ? t('less') : t('more', { count: remaining })}
                <ChevronDown aria-hidden="true" />
              </button>
            )}
          </>
        ) : (
          <p>{t('missing')}</p>
        )}
      </section>
      <aside>
        <h3>{t('data')}</h3>
        {source ? (
          <>
            <strong>{source.source.name}</strong>
            <p>
              {source.source.attribution}
              <br />
              {source.version} · {source.license}
            </p>
            <small>{t('localization')}</small>
            <TextLink href={source.source.url}>{t('database')}</TextLink>
          </>
        ) : metadata.isError ? (
          <RetryButton onRetry={() => void metadata.refetch()}>{catalog('retry')}</RetryButton>
        ) : (
          catalog('loading')
        )}
        <details className={styles.line}>
          <summary>{t('description')}</summary>
          <p className="whitespace-pre-line">{data.description}</p>
          <p>{data.etymology}</p>
        </details>
        {locale !== 'en' && (
          <details onToggle={(event) => setShow(event.currentTarget.open)}>
            <summary>{t('original')}</summary>
            {original.data ? (
              <div lang="en">
                <p className="whitespace-pre-line">{original.data.description}</p>
                <p>{original.data.etymology}</p>
              </div>
            ) : original.isError ? (
              <RetryButton onRetry={() => void original.refetch()}>{catalog('retry')}</RetryButton>
            ) : (
              catalog('loading')
            )}
          </details>
        )}
      </aside>
    </div>
  );
}

interface CitationProps {
  item: SourcesProps['references'][number];
}
function Citation({ item }: CitationProps) {
  const title = item.subtitle ? item.title : item.label;
  return (
    <>
      {item.url ? <TextLink href={item.url}>{title}</TextLink> : title}
      {item.subtitle && <small>{item.subtitle}</small>}
    </>
  );
}
