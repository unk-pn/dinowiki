'use client';

import { useQuery } from '@tanstack/react-query';
import { Ruler } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { GenusImage } from '@/shared/components/paleo/genus-image';
import { GenusLink } from '@/shared/components/paleo/genus-link';
import { ImageCredits } from '@/shared/components/paleo/image-credits';
import { Button } from '@/shared/components/ui/button';
import { RetryButton } from '@/shared/components/ui/retry-button';
import { TextLink } from '@/shared/components/ui/text-link';
import { getGenusImagery } from '@/shared/lib/genus-imagery';
import { PaleoConfigurationError, PaleoHttpError } from '@/shared/lib/paleo-api';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { panoramaWidth } from './daily';
import { Explore } from './explore';
import { geologicalTime } from './geological-time';
import { ScalePlate } from './scale-plate';
import { styles as s } from './styles';

interface Day {
  date: string;
  genus: string;
}

interface Selection {
  day: Day;
  previousPeriod?: string | undefined;
}

interface DinoPreviewProps {
  locale: PaleoLanguage;
  days: readonly [Day, ...Day[]];
}

export function DinoPreview({ locale, days }: DinoPreviewProps) {
  const t = useTranslations('Preview');
  const home = useTranslations('Home');
  const catalog = useTranslations('Catalog');
  const [selected, setSelected] = useState<Selection>({ day: days[0] });
  const scaleButton = useRef<HTMLButtonElement>(null);
  const [scale, setScale] = useState(false);
  const { genus, date } = selected.day;
  const work = getGenusImagery(genus);
  const { data, error, isPending, isFetching, refetch } = useQuery(
    paleoQueries.genus(genus, locale)
  );
  const errorKey = error instanceof PaleoHttpError ? (error.code ?? 'unavailable') : 'unavailable';
  const species = data?.species.find((item) => item.name === work?.species);
  const length = species?.lengthM;
  const { period, interval } = geologicalTime(species?.period.epochKeys);
  const landscape = isPending ? selected.previousPeriod : period;
  const number = new Intl.NumberFormat(locale);
  const singleEstimate = length && length.min === length.max;
  const metres = length
    ? home('metres', {
        value: singleEstimate
          ? number.format(length.max)
          : number.formatRange(length.min, length.max),
      })
    : null;
  const measure = singleEstimate ? '≈ ' + metres : metres;
  const dates = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });
  const diet = data?.diet === 'herbivore' || data?.diet === 'carnivore' ? data.diet : 'other';
  const motion = data?.locomotion ?? 'other';
  const fact = metres
    ? home('fact', {
        diet,
        motion,
        length: singleEstimate ? home('approx') + ' ' + metres : metres,
      })
    : home('fallback', { diet, motion, parent: data?.classification.parent.displayName ?? genus });
  function showScale() {
    setScale(true);
    scaleButton.current?.focus({ preventScroll: true });
  }
  return (
    <>
      {' '}
      <article data-genus={genus}>
        {/* The pale Brachiosaurus plate needs a narrower white cutoff. */}
        <svg width="0" height="0" aria-hidden="true" className="absolute">
          <filter id="home-paper" colorInterpolationFilters="sRGB">
            <feColorMatrix
              result="paperMask"
              values={
                genus === 'Brachiosaurus'
                  ? '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -8 -8 -8 23.6 0'
                  : '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.5 -1.5 -1.5 3.9 0'
              }
            />
            <feComposite in="SourceGraphic" in2="paperMask" operator="in" />
          </filter>
        </svg>
        <div className={scale ? s.plate : s.scene} data-period={scale ? undefined : landscape}>
          <div className={s.frame}>
            <div className={s.modes} role="group" aria-label={home('view')}>
              {(['panorama', 'scale'] as const).map((mode) => (
                <Button
                  type="button"
                  size="sm"
                  key={mode}
                  ref={mode === 'scale' ? scaleButton : undefined}
                  variant="ghost"
                  aria-pressed={scale === (mode === 'scale')}
                  onClick={() => setScale(mode === 'scale')}
                >
                  {home(mode)}
                </Button>
              ))}
            </div>
            <div className={s.copy}>
              <div className={s.label}>
                {home('today')}
                <time dateTime={date}>{fullDate.format(new Date(date))}</time>
              </div>
              <div className={s.intro} aria-live="polite" aria-atomic="true">
                <div className={s.heading}>
                  <h1>{data?.displayName || genus}</h1>
                  {work && <i lang="la">{work.species}</i>}
                </div>
                <div className={s.info}>
                  {isPending && <p role="status">{t('loading', { genus })}</p>}
                  {data && <p data-fact="">{fact}</p>}
                  {error && (
                    <div>
                      <p role="alert">
                        {error instanceof PaleoConfigurationError
                          ? t('errors.configuration')
                          : t(`errors.${errorKey}`, { genus })}
                      </p>
                      {!(error instanceof PaleoConfigurationError) && (
                        <RetryButton
                          disabled={isFetching}
                          onRetry={() => void refetch({ cancelRefetch: false })}
                        >
                          {isFetching ? t('refreshing') : catalog('retry')}
                        </RetryButton>
                      )}
                    </div>
                  )}
                  {scale ? (
                    <GenusLink genus={genus}>{home('open')}</GenusLink>
                  ) : (
                    <div className="dark">
                      <Button asChild>
                        <GenusLink variant="unstyled" genus={genus}>
                          {home('open')}
                        </GenusLink>
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            {work &&
              (scale ? (
                <ScalePlate
                  pending={isPending}
                  key={genus}
                  work={work}
                  length={length}
                  label={measure}
                />
              ) : (
                <div className={s.wall}>
                  <div className={s.art} style={{ width: panoramaWidth(length) + '%' }}>
                    <GenusLink
                      variant="unstyled"
                      genus={genus}
                      aria-label={home('open') + ' · ' + work.species}
                    >
                      <GenusImage key={genus} work={work} size="lightbox" />
                    </GenusLink>
                    {measure && (
                      <button
                        className={s.measure}
                        type="button"
                        onClick={showScale}
                        aria-label={home('compare') + ' · ' + measure}
                      >
                        {measure}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            <div className={s.base}>
              {work && (
                <details key={genus}>
                  <summary>{home('credits')}</summary>
                  <p>
                    <i lang="la">{work.species}</i> ·{' '}
                    <ImageCredits work={work} variant="lightbox" />
                    <br />
                    {catalog('imageProcessing')} {work.note?.[locale]} {home('landscape')}
                    <br />
                    <TextLink href="https://open-paleo.org/">Open Paleo</TextLink>
                  </p>
                </details>
              )}
              {!scale && (
                <button type="button" onClick={showScale}>
                  <Ruler size={16} aria-hidden="true" />
                  {home('compare')}
                </button>
              )}
            </div>
          </div>
        </div>
        <div className={s.archive}>
          <div>
            <small>
              {new Intl.DateTimeFormat(locale, {
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
              }).format(new Date(date))}
            </small>
            <h2>{home('days')}</h2>
          </div>
          <div role="group" aria-label={home('days')}>
            {days.map((day) => (
              <button
                type="button"
                key={day.date}
                aria-pressed={date === day.date}
                onClick={() => setSelected({ day, previousPeriod: landscape })}
              >
                <time dateTime={day.date}>{dates.format(new Date(day.date))}</time>
                <strong lang="la">{day.genus}</strong>
              </button>
            ))}
          </div>
        </div>
      </article>
      <Explore
        genus={genus}
        parent={data?.classification.parent.displayName}
        interval={interval}
        dates={species?.period}
        locale={locale}
      />
    </>
  );
}
