import { useTranslations } from 'next-intl';

import { TextLink } from '@/shared/components/ui/text-link';
import type { GenusImagery } from '@/shared/lib/genus-imagery';

interface ImageCreditsProps {
  work: GenusImagery;
  variant: 'card' | 'detail' | 'species' | 'lightbox';
}

export function ImageCredits({ work, variant }: ImageCreditsProps) {
  const t = useTranslations('Catalog');
  const labels = useTranslations('Genus');
  const { author, source, rights } = work;
  if (variant === 'card')
    return (
      <span className="caption text-muted-foreground">
        {author} · {rights.label}
      </span>
    );
  const sourceLabel = variant === 'lightbox' ? t('imageSource') : labels('source');
  return (
    <span className="caption text-muted-foreground">
      {variant !== 'species' && author + ' · '}
      <TextLink href={source}>{variant === 'species' ? author : sourceLabel}</TextLink>
      {' · '}
      {rights.url ? <TextLink href={rights.url}>{rights.label}</TextLink> : rights.label}
    </span>
  );
}
