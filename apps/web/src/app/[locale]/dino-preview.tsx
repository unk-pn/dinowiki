'use client';

import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PaleoConfigurationError, PaleoHttpError } from '@/lib/paleo-api';
import { paleoQueries } from '@/lib/paleo-queries';
import type { PaleoLanguage } from '@dinowiki/contracts';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

export function DinoPreview({
  genus,
  locale,
}: {
  genus: string;
  locale: PaleoLanguage;
}) {
  const t = useTranslations('Preview');
  const { data, error, isPending, isFetching, refetch } = useQuery(
    paleoQueries.genus(genus, locale)
  );
  const errorKey =
    error instanceof PaleoHttpError
      ? (error.code ?? 'unavailable')
      : 'unavailable';

  if (isPending) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {t('loading', { genus })}
      </p>
    );
  }

  return (
    <section className="flex flex-col items-start gap-5">
      {data && (
        <div className="flex flex-col gap-3">
          <h2 className="display-s">
            {!data.displayName || data.displayName === data.genus ? (
              <i>{data.genus}</i>
            ) : (
              data.displayName
            )}
          </h2>
          {data.displayName && data.displayName !== data.genus && (
            <p className="text-sm text-muted-foreground">
              <i>{data.genus}</i>
            </p>
          )}
          <p className="body-m reading whitespace-pre-line">
            {data.description}
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="body-s flex items-start gap-2">
          <CircleAlert
            aria-hidden="true"
            size={18}
            className="mt-1 shrink-0 text-destructive"
          />
          {error instanceof PaleoConfigurationError
            ? t('errors.configuration')
            : t(`errors.${errorKey}`, { genus })}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={isFetching}
        aria-busy={isFetching}
        onClick={() => void refetch({ cancelRefetch: false })}
      >
        {isFetching ? t('refreshing') : t('refresh')}
      </Button>
    </section>
  );
}
