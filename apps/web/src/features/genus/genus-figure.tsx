import { useTranslations } from 'next-intl';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { GenusImage } from '@/shared/components/paleo/genus-image';
import { TaxonName } from '@/shared/components/paleo/taxon-name';
import { ImageLightbox } from '@/shared/components/ui/image-lightbox';
import type { GenusImagery } from '@/shared/lib/genus-imagery';

interface GenusFigureProps {
  work: GenusImagery;
  locale: PaleoLanguage;
  displayName: string;
  genus: string;
}

export function GenusFigure({ work, locale, displayName, genus }: GenusFigureProps) {
  const t = useTranslations('Catalog');
  const caption = (
    <figcaption className="caption space-y-1 text-muted-foreground">
      <p>
        {t('reconstruction')} <i lang="la">{work.species}</i>
      </p>
      {work.note && <p>{work.note[locale]}</p>}
      <p>
        {work.author}
        {' · '}
        <a className="text-link" href={work.source}>
          {t('imageSource')}
        </a>
        {' · '}
        {work.rights.url ? (
          <a className="text-link" href={work.rights.url}>
            {work.rights.label}
          </a>
        ) : (
          work.rights.label
        )}
      </p>
      <p>{t('imageProcessing')}</p>
    </figcaption>
  );

  return (
    <figure className="max-w-[640px] space-y-2">
      <ImageLightbox
        title={<TaxonName genus={genus} displayName={displayName} inline />}
        triggerLabel={t('imageEnlarge', { species: work.species })}
        closeLabel={t('imageClose')}
        thumbnail={<GenusImage work={work} size="detail" />}
      >
        <figure className="space-y-2">
          <GenusImage work={work} size="lightbox" />
          {caption}
        </figure>
      </ImageLightbox>
      {caption}
    </figure>
  );
}
