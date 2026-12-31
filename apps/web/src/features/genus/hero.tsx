import { ImageIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, useLayoutEffect, useRef } from 'react';

import { Link } from '@/i18n/navigation';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { getGenusImagery } from '@/shared/lib/genus-imagery';

import { GenusFigure } from './genus-figure';
import type { RecordData } from './model';
import { periodHref } from './period-navigation';
import { labels, range } from './science';
import { styles } from './styles';

export function GenusHero({ data, locale, vocabulary, context }: RecordData) {
  const t = useTranslations('Genus');
  const shell = useTranslations('Shell');
  const catalog = useTranslations('Catalog');
  const work = getGenusImagery(data.genus);
  const typical = context?.species.find((item) => item.typeSpecies)?.name;
  const measured =
    data.species.find((s) => s.name === typical && s.lengthM) ??
    data.species.find((s) => s.lengthM);
  const epoch = labels(data.period.epochKeys, vocabulary, 'epochs');
  const stages = data.period.stageKeys.length > 0;
  const intervals = stages ? data.period.stageKeys : data.period.epochKeys;
  const localized = data.genus !== data.displayName;
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const heading = title.current;
    if (!heading || typeof ResizeObserver === 'undefined') return;
    function fit() {
      if (!heading || !heading.clientWidth) return;
      heading.style.removeProperty('font-size');
      const available = heading.clientWidth;
      const natural = heading.scrollWidth;
      if (natural > available) {
        const base = parseFloat(getComputedStyle(heading).fontSize);
        let size = (base * (available - 2)) / natural;
        // Glyph rounding and fixed letter spacing can make the first estimate too wide.
        heading.style.fontSize = size + 'px';
        while (heading.scrollWidth > available && size > 1) {
          size = Math.max(1, Math.min(size - 1, (size * available) / heading.scrollWidth));
          heading.style.fontSize = size + 'px';
        }
      }
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(heading);
    document.fonts?.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', fit);
    };
  }, [data.displayName, data.genus]);
  return (
    <header>
      <Breadcrumbs
        label={shell('breadcrumbs')}
        items={[{ label: shell('catalog'), href: '/catalog' }]}
        current={data.displayName}
      />
      <div className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>
            {[data.classification.parent.displayName, epoch].filter(Boolean).join(' · ')}
          </p>
          <h1 ref={title}>{localized ? data.displayName : <i lang="la">{data.genus}</i>}</h1>
          {localized && (
            <p className="mt-3 font-serif text-2xl text-muted-foreground italic" lang="la">
              {data.genus}
            </p>
          )}
        </div>
        {work ? (
          <GenusFigure
            work={work}
            locale={locale}
            displayName={data.displayName}
            genus={data.genus}
          />
        ) : (
          <div className={styles.missing}>
            <ImageIcon aria-hidden="true" />
            {catalog('imageMissing')}
          </div>
        )}
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>{t('diet')}</dt>
          <dd>{data.diet ? labels([data.diet], vocabulary, 'diet') : t('missing')}</dd>
        </div>
        <div>
          <dt>{t('motion')}</dt>
          <dd>
            {data.locomotion ? labels([data.locomotion], vocabulary, 'locomotion') : t('missing')}
          </dd>
        </div>
        <div>
          <dt>{t(data.period.stageKeys.length ? 'stage' : 'epoch')}</dt>
          <dd>
            {intervals.length
              ? intervals.map((key, index) => (
                  <Fragment key={key}>
                    {index > 0 ? ', ' : null}
                    <Link
                      className="underline underline-offset-4 hover:text-brand-text"
                      href={periodHref(key)}
                    >
                      {labels([key], vocabulary, stages ? 'stages' : 'epochs')}
                    </Link>
                  </Fragment>
                ))
              : t('missing')}
          </dd>
        </div>
        <div>
          <dt>{t('length')}</dt>
          <dd>
            {measured?.lengthM ? (
              <>
                {range(measured.lengthM, locale)} {t('metres')}
                <small>
                  <i lang="la">{measured.name}</i>
                </small>
              </>
            ) : (
              t('estimate')
            )}
          </dd>
        </div>
        <div>
          <dt>{t('recordLabel')}</dt>
          <dd>{data.speciesCount || t('missing')}</dd>
        </div>
      </dl>
    </header>
  );
}
