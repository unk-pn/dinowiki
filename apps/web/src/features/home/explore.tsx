import { useTranslations } from 'next-intl';

import type { GenusSpecies, PaleoLanguage } from '@dinowiki/contracts';

import { TextLink } from '@/shared/components/ui/text-link';

import { styles as s } from './styles';

interface ExploreProps {
  genus: string;
  parent: string | undefined;
  interval: string | undefined;
  dates: GenusSpecies['period'] | undefined;
  locale: PaleoLanguage;
}

export function Explore({ genus, parent, interval, dates, locale }: ExploreProps) {
  const t = useTranslations('Home');
  const shell = useTranslations('Shell');
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
  const age =
    dates?.fromMa != null && dates.toMa != null
      ? t('age', { from: number.format(dates.fromMa), to: number.format(dates.toMa) })
      : null;
  const timeHref = interval ? '/periods#layer=' + encodeURIComponent(interval) : '/periods';
  return (
    <nav className={s.content} aria-label={t('explore')}>
      <h2>{t('explore')}</h2>
      <div className={s.explore}>
        <TextLink href={'/evolution?genus=' + encodeURIComponent(genus)}>
          <span className={s.label}>{shell('evolution')}</span>
          <span className={s.question}>
            {t.rich('relatives', { em: (words) => <em>{words}</em> })}
          </span>
          <small>{parent || genus}</small>
          <svg viewBox="0 0 160 68" aria-hidden="true">
            <path
              d="M4 35C39 35 33 16 70 16S110 7 147 7M70 16C110 16 114 28 148 28M4 35C57 35 60 49 103 49S127 60 147 60"
              fill="none"
              stroke="currentColor"
            />
            <circle cx="4" cy="35" r="2" />
            <circle cx="70" cy="16" r="2" />
            <circle cx="147" cy="7" r="2" />
            <circle cx="148" cy="28" r="2" />
            <circle cx="147" cy="60" r="2" />
          </svg>
        </TextLink>
        <TextLink href={timeHref}>
          <span className={s.label}>{t('geology')}</span>
          <span className={s.question}>
            {interval
              ? t.rich('contemporaries', {
                  epoch: interval.replaceAll(' ', ''),
                  em: (words) => <em>{words}</em>,
                })
              : t('timeline')}
          </span>
          {age && <small>{age}</small>}
          <svg viewBox="0 0 160 68" aria-hidden="true">
            <g fill="none" stroke="currentColor">
              <path d="M6 48Q24 38 44 43T85 34T126 31T154 26M6 42Q22 34 44 37T85 28T126 25T154 20M6 35Q20 30 44 30T85 22T126 18T154 14M6 28Q23 19 44 24T85 15T126 13T154 7M6 54Q26 47 44 48T85 40T126 37T154 32M6 60Q26 53 44 55T85 47T126 44T154 39" />
            </g>
          </svg>
        </TextLink>
      </div>
      <TextLink href="/catalog">{t('catalog')}</TextLink>
    </nav>
  );
}
