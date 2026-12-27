'use client';

import type { GenusImagery } from '@/lib/genus-imagery';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

export function GenusImage({
  work,
  size = 'card',
}: {
  work: GenusImagery;
  size?: 'card' | 'detail' | 'lightbox';
}) {
  const t = useTranslations('Catalog');
  const [failed, setFailed] = useState(false);
  const detail = size !== 'card';
  const variants = detail ? work.variants : work.variants.slice(0, 2);

  return (
    <span
      className="genus-image"
      style={
        detail ? { aspectRatio: work.width + ' / ' + work.height } : undefined
      }
      data-illustration={work.id}
    >
      {failed ? (
        <span className="caption text-muted-foreground" role="status">
          {t('imageUnavailable')}
        </span>
      ) : (
        // These local variants are generated ahead of time, including those with transparency.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={work.variants[0].src}
          srcSet={variants
            .map(({ src, width }) => `${src} ${width}w`)
            .join(', ')}
          sizes={
            size === 'lightbox'
              ? '(max-width: 1024px) calc(100vw - 56px), 960px'
              : detail
                ? '(max-width: 640px) calc(100vw - 40px), 640px'
                : 'auto, (max-width: 640px) calc(100vw - 56px), 280px'
          }
          width={work.width}
          height={work.height}
          alt={detail ? t('imageDescription', { species: work.species }) : ''}
          loading={detail ? 'eager' : 'lazy'}
          decoding="async"
          ref={(image) => {
            // Recover errors that occurred before hydration. A newly inserted
            // responsive image can be complete before it has selected a URL.
            if (
              image?.currentSrc &&
              image.complete &&
              image.naturalWidth === 0
            ) {
              setFailed(true);
            }
          }}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
