import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { Periods } from '@/features/periods';
import { routing } from '@/i18n/routing';
import { PageLoading } from '@/shared/components/ui/page-loading';
import { paleoQueries } from '@/shared/lib/paleo-queries';
import { getQueryClient } from '@/shared/lib/query-client';

interface SectionProps {
  locale: PaleoLanguage;
}
async function Section({ locale }: SectionProps) {
  const client = getQueryClient();
  await client.prefetchQuery(paleoQueries.periods(locale));
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <Periods key={locale} locale={locale} />
    </HydrationBoundary>
  );
}
export async function generateMetadata({ params }: PageProps<'/[locale]/periods'>) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Periods' });
  return { title: t('title') + ' – DinoWiki' };
}
export default async function PeriodsPage({ params }: PageProps<'/[locale]/periods'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Periods' });
  return (
    <Suspense fallback={<PageLoading label={t('loading')} />}>
      <Section locale={locale} />
    </Suspense>
  );
}
