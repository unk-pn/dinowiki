import { MoveDiagonal, ZoomIn } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { GenusImage } from '@/shared/components/paleo/genus-image';
import { ImageCredits } from '@/shared/components/paleo/image-credits';
import { TaxonName } from '@/shared/components/paleo/taxon-name';
import { ImageLightbox } from '@/shared/components/ui/image-lightbox';
import type { GenusImagery } from '@/shared/lib/genus-imagery';

interface GenusFigureProps {
  work: GenusImagery;
  speciesOnly?: boolean;
  locale: PaleoLanguage;
  displayName: string;
  genus: string;
}

export function GenusFigure({ work, locale, displayName, genus, speciesOnly }: GenusFigureProps) {
  const labels = useTranslations('Genus');
  const t = useTranslations('Catalog');
  const caption = (
    <figcaption className="caption space-y-1 text-muted-foreground">
      <p>
        {t('reconstruction')} <i lang="la">{work.species}</i>
      </p>
      {work.note && <p>{work.note[locale]}</p>}
      <p>
        <ImageCredits work={work} variant="lightbox" />
      </p>
      <p>{t('imageProcessing')}</p>
    </figcaption>
  );

  return (
    <figure className="w-full space-y-2">
      <ImageLightbox
        title={<TaxonName genus={genus} displayName={displayName} inline />}
        triggerLabel={t('imageEnlarge', { species: work.species })}
        closeLabel={t('imageClose')}
        thumbnail={
          <span className="relative block">
            <GenusImage work={work} size={speciesOnly ? 'species' : 'detail'} />
            <span className="absolute right-2 bottom-2 rounded-full border bg-background p-2">
              {speciesOnly ? (
                <ZoomIn size={17} aria-hidden="true" />
              ) : (
                <MoveDiagonal size={14} aria-hidden="true" />
              )}
            </span>
          </span>
        }
      >
        <figure className="space-y-2">
          <GenusImage work={work} size="lightbox" />
          {caption}
        </figure>
      </ImageLightbox>
      <figcaption>
        {speciesOnly ? (
          labels('art')
        ) : (
          <span>
            {labels('reconstruction')} <i lang="la">{work.species}</i>
          </span>
        )}
        <br />
        <ImageCredits work={work} variant={speciesOnly ? 'species' : 'detail'} />
        <br />
        <span>
          {t('imageProcessing')} {!speciesOnly && work.note?.[locale]}
        </span>
      </figcaption>
    </figure>
  );
}
