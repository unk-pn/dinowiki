import { useTranslations } from 'next-intl';

import { TextLink } from '@/shared/components/ui/text-link';
import { repositoryUrl } from '@/shared/lib/repository';

import { Artwork } from './artwork';
import { attribution, license, release, version } from './citation';
import { CopyCitation } from './copy-citation';
import { Desk } from './desk';
import { styles as s } from './styles';

interface SourceProps {
  href: string;
  children: string;
}
function Source({ href, children }: SourceProps) {
  return (
    <TextLink className={s.out} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </TextLink>
  );
}

function Tools() {
  const t = useTranslations('Credits');
  return (
    <dl className={s.tech}>
      <div>
        <dt>{t('interface')}</dt>
        <dd>
          <Source href="https://nextjs.org/">Next.js</Source>
          <Source href="https://react.dev/">React</Source>
          <Source href="https://tailwindcss.com/">Tailwind CSS</Source>
        </dd>
      </div>
      <div>
        <dt>{t('server')}</dt>
        <dd>
          <Source href="https://expressjs.com/">Express</Source>
        </dd>
      </div>
      <div>
        <dt>{t('development')}</dt>
        <dd>
          <Source href="https://www.typescriptlang.org/">TypeScript</Source>
          <Source href="https://bun.com/">Bun</Source>
        </dd>
      </div>
      <div>
        <dt>{t('code')}</dt>
        <dd>
          <Source href={repositoryUrl + '/blob/main/LICENSE'}>{t('mit')}</Source>
        </dd>
      </div>
    </dl>
  );
}

export function Credits() {
  const t = useTranslations('Credits');
  return (
    <div className={s.main}>
      <header className={s.intro}>
        <div>
          <p className={s.eyebrow}>{t('title')}</p>
          <h1 className={s.title}>{t('heading')}</h1>
        </div>
        <p className={s.deck}>{t('intro')}</p>
      </header>
      <Desk
        artwork={<Artwork />}
        panels={{
          data: (
            <>
              <div className={s.tag}>{t('data')}</div>
              <h2>Open Paleo</h2>
              <p className={s.lead}>{t('dataIntro')}</p>
              <p className={s.note}>{t('dataNote')}</p>
              <div className={s.source}>
                <p>
                  <cite>{attribution}</cite>
                </p>
                <p className={s.sourceLinks}>
                  <Source href="https://open-paleo.org/data/">Open Paleo</Source>
                  <Source href={release}>{t('version', { version })}</Source>
                  <Source href={license}>CC BY 4.0</Source>
                </p>
                <CopyCitation />
              </div>
            </>
          ),
          images: (
            <>
              <div className={s.tag}>{t('images')}</div>
              <h2>{t('artists')}</h2>
              <p className={s.lead}>{t('imagesIntro')}</p>
              <div className={s.caption}>
                <h3>{t('reuse')}</h3>
                <p className={s.note}>{t('terms')}</p>
              </div>
            </>
          ),
          tech: (
            <>
              <div className={s.tag}>{t('tools')}</div>
              <h2>{t('screen')}</h2>
              <p className={s.lead}>{t('techIntro')}</p>
              <Tools />
            </>
          ),
          community: (
            <>
              <div className={s.tag}>{t('community')}</div>
              <h2>{t('people')}</h2>
              <p className={s.lead}>{t('communityIntro')}</p>
              <p className={s.note}>{t('contributors')}</p>
              <div className={s.correction}>
                <h3>{t('error')}</h3>
                <p className={s.note}>{t('report')}</p>
                <Source href={repositoryUrl + '/issues'}>{t('issues')}</Source>
              </div>
            </>
          ),
        }}
      />
    </div>
  );
}
