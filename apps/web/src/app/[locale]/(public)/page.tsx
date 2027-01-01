import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { DailyFeature, dailyGenus, DinoPreview, HomeSections } from '@/features/home';
import { routing } from '@/i18n/routing';
import { paleoQueries } from '@/shared/lib/paleo-queries';
import { getQueryClient } from '@/shared/lib/query-client';

interface PreviewProps {
  locale: PaleoLanguage;
  genus: string;
}

async function Preview({ locale, genus }: PreviewProps) {
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(paleoQueries.genus(genus, locale));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DinoPreview genus={genus} locale={locale} />
    </HydrationBoundary>
  );
}

export async function generateMetadata({
  params,
}: PageProps<'/[locale]'>): Promise<{ title: string }> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Shell' });
  return { title: t('home') + ' – DinoWiki' };
}

export default async function HomePage({ params, searchParams }: PageProps<'/[locale]'>) {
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
        <Today locale={locale} searchParams={searchParams} />
      </Suspense>
      <HomeSections locale={locale} />
    </>
  );
}

interface TodayProps {
  locale: PaleoLanguage;
  searchParams: PageProps<'/[locale]'>['searchParams'];
}

async function Today({ locale, searchParams }: TodayProps) {
  await connection();
  const preview = process.env.NODE_ENV === 'development' && (await searchParams).previewDate;
  const now =
    typeof preview === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(preview) &&
    Number.isFinite(Date.parse(preview))
      ? new Date(preview)
      : new Date();
  const genus = dailyGenus(now);
  const t = await getTranslations({ locale, namespace: 'Preview' });
  return (
    <DailyFeature locale={locale} date={now.toISOString().slice(0, 10)} genus={genus}>
      <Suspense fallback={<p role="status">{t('loading', { genus })}</p>}>
        <Preview locale={locale} genus={genus} />
      </Suspense>
    </DailyFeature>
  );
}
