import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { AboutSection, DinoPreview, recentDays } from '@/features/home';
import { routing } from '@/i18n/routing';
import { paleoQueries } from '@/shared/lib/paleo-queries';
import { getQueryClient } from '@/shared/lib/query-client';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]'>): Promise<{ title: string }> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Shell' });
  return { title: t('home') + ' – DinoWiki' };
}

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Preview' });

  return (
    <>
      <Suspense
        fallback={
          <p className="p-6 text-center" role="status">
            {t('heading')}
          </p>
        }
      >
        <Today locale={locale} />
      </Suspense>
      <AboutSection locale={locale} />
    </>
  );
}

interface TodayProps {
  locale: PaleoLanguage;
}

async function Today({ locale }: TodayProps) {
  await connection();
  const days = recentDays(new Date());
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(paleoQueries.genus(days[0].genus, locale));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DinoPreview locale={locale} days={days} />
    </HydrationBoundary>
  );
}
