import { getTranslations } from 'next-intl/server';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { styles as s } from './styles';

interface AboutSectionProps {
  locale: PaleoLanguage;
}

export async function AboutSection({ locale }: AboutSectionProps) {
  const t = await getTranslations({ locale, namespace: 'Home' });
  return (
    <section id="about" className={s.story}>
      <h2>{t('about')}</h2>
      <div>
        <p>{t('clues')}</p>
        <p>{t('project')}</p>
      </div>
    </section>
  );
}
