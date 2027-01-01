import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { BranchNode, PaleoLanguage } from '@dinowiki/contracts';

import { GenusLink } from '@/shared/components/paleo/genus-link';
import { RetryButton } from '@/shared/components/ui/retry-button';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { styles as s } from './styles';

interface InspectorProps {
  node: BranchNode;
  locale: PaleoLanguage;
  clear: () => void;
  locate: (index: number) => void;
  path: BranchNode[];
}
export function Inspector({ node, locale, clear, locate, path }: InspectorProps) {
  const t = useTranslations('Evolution');
  const { key, kind, displayName, rank } = node;
  const genus = kind === 'genus';
  const g = useQuery({ ...paleoQueries.genus(key, locale), enabled: genus });
  const c = useQuery({ ...paleoQueries.clade(key, locale), enabled: !genus });
  const result = genus ? g : c;
  const text = result.data?.description ?? '';
  const translated = locale === 'ru' && /[а-яё]/i.test(text);
  const summary = text.match(/^.{100,}?[.!?](?=\s)/)?.[0] ?? text;
  const dispute = genus ? g.data?.classification.disputeSummary : node.dispute;
  const title = displayName !== key ? displayName : key;
  return (
    <section className={s.info} id="taxon" aria-labelledby="selected-name" aria-live="polite">
      <div className={s.spread}>
        <header>
          <div className={s.kicker}>{rank ?? t(kind)}</div>
          <h2 id="selected-name">{genus ? <GenusLink genus={key}>{title}</GenusLink> : title}</h2>
          {title !== key && <i lang="la">{key}</i>}
        </header>
        <div>
          {result.isPending ? (
            t('loading')
          ) : result.isError ? (
            <RetryButton onRetry={() => void result.refetch()}>
              {t('error')} {t('retry')}
            </RetryButton>
          ) : (
            <>
              {locale === 'ru' && !translated && <small>{t('original')}</small>}
              <p lang={translated ? 'ru' : 'en'}>{summary}</p>
              {summary !== text && (
                <details key={key}>
                  <summary>{t('more')}</summary>
                  <p lang={translated ? 'ru' : 'en'}>{text}</p>
                </details>
              )}
              {!genus && c.data?.type_genus && (
                <p>
                  {t('type')} <i lang="la">{c.data.type_genus}</i>
                </p>
              )}
              {dispute && <p>* {dispute}</p>}
            </>
          )}
        </div>
      </div>
      <div className={s.trail}>
        <nav aria-label={t('path')}>
          <ol>
            {path.map((item, i) => (
              <li key={item.key}>
                <button
                  aria-current={item === node ? 'location' : undefined}
                  onClick={() => locate(i)}
                >
                  {item.key}
                </button>
                {i < path.length - 1 && <span aria-hidden="true">›</span>}
              </li>
            ))}
          </ol>
        </nav>
        <button onClick={clear}>{t('clear')}</button>
      </div>
    </section>
  );
}
