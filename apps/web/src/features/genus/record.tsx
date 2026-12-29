'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { Button } from '@/shared/components/ui/button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { PaleoHttpError } from '@/shared/lib/paleo-api';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { Atlas } from './atlas';

interface LoadingResultsProps {
  label: string;
}

function LoadingResults({ label }: LoadingResultsProps) {
  return (
    <div role="status" className="space-y-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-20" />
        ))}
      </div>
    </div>
  );
}

interface GenusRecordProps {
  locale: PaleoLanguage;
  genus: string;
}

export function GenusRecord({ locale, genus }: GenusRecordProps) {
  const t = useTranslations('Catalog');
  const query = useQuery(paleoQueries.genus(genus, locale));
  const data = query.data;
  if (query.isPending) return <LoadingResults label={t('loading')} />;
  if (!data) {
    if (
      query.error instanceof PaleoHttpError &&
      query.error.status === 404 &&
      query.error.code === 'not_found'
    )
      return <h1 className="heading-m">{t('missingGenus')}</h1>;
    return (
      <div className="space-y-4">
        <p role="alert">{t('error')}</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          {t('retry')}
        </Button>
      </div>
    );
  }
  return <Atlas data={data} locale={locale} />;
}
