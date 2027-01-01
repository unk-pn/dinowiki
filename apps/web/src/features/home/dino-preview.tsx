'use client';

import { useQuery } from '@tanstack/react-query';
import { CircleAlert, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { IconButton } from '@/shared/components/ui/icon-button';
import { PaleoConfigurationError, PaleoHttpError } from '@/shared/lib/paleo-api';
import { paleoQueries } from '@/shared/lib/paleo-queries';

interface DinoPreviewProps {
  genus: string;
  locale: PaleoLanguage;
}

export function DinoPreview({ genus, locale }: DinoPreviewProps) {
  const t = useTranslations('Preview');
  const { data, error, isPending, isFetching, refetch } = useQuery(
    paleoQueries.genus(genus, locale)
  );
  const errorKey = error instanceof PaleoHttpError ? (error.code ?? 'unavailable') : 'unavailable';

  if (isPending) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {t('loading', { genus })}
      </p>
    );
  }

  return (
    <div>
      <h1>{data?.displayName || genus}</h1>
      {data?.displayName && data.displayName !== genus && <i>{genus}</i>}
      {data && (
        <p className="whitespace-pre-line">
          {new Intl.Segmenter(locale, { granularity: 'sentence' })
            .segment(data.description)
            .containing(0)
            ?.segment.trim()}
        </p>
      )}
      {error && (
        <p role="alert" className="body-s flex items-start gap-2">
          <CircleAlert aria-hidden="true" size={18} className="mt-1 shrink-0 text-destructive" />
          {error instanceof PaleoConfigurationError
            ? t('errors.configuration')
            : t(`errors.${errorKey}`, { genus })}
        </p>
      )}
      <IconButton
        label={isFetching ? t('refreshing') : t('refresh')}
        disabled={isFetching}
        aria-busy={isFetching}
        onClick={() => void refetch({ cancelRefetch: false })}
      >
        <RefreshCw size={14} />
      </IconButton>
    </div>
  );
}
