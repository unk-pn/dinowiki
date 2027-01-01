import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { Link } from '@/i18n/navigation';
import { GenusImage } from '@/shared/components/paleo/genus-image';
import { GenusLink } from '@/shared/components/paleo/genus-link';
import { ImageCredits } from '@/shared/components/paleo/image-credits';
import { getGenusImagery } from '@/shared/lib/genus-imagery';

import { Story } from './story';
import { styles as s } from './styles';

const news = [
  [
    '2026-12-14',
    'Johns Hopkins University',
    'predator',
    'https://hub.jhu.edu/2026/12/14/newly-identified-predatory-dinosaur/',
  ],
  [
    '2026-12-07',
    'Stony Brook University',
    'raptor',
    'https://news.stonybrook.edu/newsroom/press-release/medical/multiple-species-of-the-fearsome-velociraptor-existed/',
  ],
  [
    '2026-12-02',
    'Smithsonian Institution',
    'skull',
    'https://www.si.edu/newsdesk/releases/smithsonian-acquires-exceptionally-complete-skull-iconic-armored-dinosaur-lived',
  ],
] as const;

interface DailyFeatureProps {
  locale: PaleoLanguage;
  genus: string;
  date: string;
  children: React.ReactNode;
}

export async function DailyFeature({ locale, genus, date, children }: DailyFeatureProps) {
  const [t, catalog] = await Promise.all([
    getTranslations({ locale, namespace: 'Home' }),
    getTranslations({ locale, namespace: 'Catalog' }),
  ]);
  const work = getGenusImagery(genus);
  const format = dayFormat(locale);
  return (
    <article data-genus={genus}>
      <div className={s.scene}>
        <div className={s.frame}>
          <div className={s.copy}>
            <div className={s.label}>
              {t('today')}
              <time dateTime={date}>{format.format(new Date(date))}</time>
            </div>
            {children}
            <GenusLink variant="unstyled" className={s.action} genus={genus}>
              {t('open')} <ArrowRight size={19} />
            </GenusLink>
          </div>
          {work && (
            <div className={s.art}>
              <GenusImage key={genus} work={work} size="lightbox" />
            </div>
          )}
          <div className={s.base}>
            <a href="#about">
              <ArrowDown size={18} />
              {t('about')}
            </a>
            {work && (
              <details>
                <summary>
                  <ImageCredits work={work} variant="card" />
                </summary>
                <p>
                  <i lang="la">{work.species}</i> · <ImageCredits work={work} variant="lightbox" />
                  <br />
                  {catalog('imageProcessing')} {work.note?.[locale]} {t('landscape')}
                </p>
              </details>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function dayFormat(locale: PaleoLanguage) {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

interface HomeSectionsProps {
  locale: PaleoLanguage;
}

export async function HomeSections({ locale }: HomeSectionsProps) {
  const [t, shell] = await Promise.all([
    getTranslations({ locale, namespace: 'Home' }),
    getTranslations({ locale, namespace: 'Shell' }),
  ]);
  const format = dayFormat(locale);
  return (
    <div className={s.content}>
      <Story title={t('about')} phrases={[t('one'), t('two'), t('three'), t('four')]} />
      <nav className={s.explore} aria-label={t('explore')}>
        {(['catalog', 'evolution'] as const).map((key) => (
          <Link key={key} href={'/' + key}>
            <span>
              {shell(key)} <ArrowRight />
            </span>
            {t(key)}
          </Link>
        ))}
      </nav>
      <section className={s.news}>
        <h2>{t('news')}</h2>
        {news.map(([day, source, key, url]) => (
          <a href={url} key={url}>
            <time dateTime={day}>{format.format(new Date(day))}</time>
            <strong>{t(key)}</strong>
            <small>{source}</small>
            <ArrowUpRight size={20} />
          </a>
        ))}
      </section>
      <footer className={s.footer}>
        <b>DinoWiki</b>
        <a href="https://open-paleo.org/">
          Open Paleo <ArrowUpRight size={14} />
        </a>
        <a href="https://github.com/unk-pn/dinowiki">
          GitHub <ArrowUpRight size={14} />
        </a>
      </footer>
    </div>
  );
}
