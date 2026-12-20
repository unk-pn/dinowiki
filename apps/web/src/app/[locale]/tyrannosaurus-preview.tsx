'use client';

import { Button } from '@/components/ui/button';
import { PaleoConfigurationError, PaleoHttpError } from '@/lib/paleo-api';
import { paleoQueries } from '@/lib/paleo-queries';
import type { PaleoLanguage } from '@dinowiki/contracts';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

export function TyrannosaurusPreview({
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
        {t('loading')}
      </p>
    );
  }

  return (
    <section className="flex flex-col items-start gap-5">
      {data && (
        <div className="flex flex-col gap-3">
          <h2 className="text-3xl font-semibold text-balance">
            {data.displayName}
          </h2>
          {data.displayName !== data.genus && (
            <p className="text-sm text-muted-foreground">
              <i lang="la">{data.genus}</i>
            </p>
          )}
          <p className="max-w-prose leading-relaxed whitespace-pre-line">
            {data.description}
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error instanceof PaleoConfigurationError
            ? t('errors.configuration')
            : t(`errors.${errorKey}`)}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={isFetching}
        onClick={() => void refetch()}
      >
        {isFetching ? t('refreshing') : t('refresh')}
      </Button>
    </section>
  );
}
