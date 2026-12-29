import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { Catalog, CatalogLoading, pageSize, parseCatalogParams } from '@/features/catalog';
import { routing } from '@/i18n/routing';
import { paleoQueries } from '@/shared/lib/paleo-queries';
import { getQueryClient } from '@/shared/lib/query-client';

interface ResultsProps {
  locale: PaleoLanguage;
  searchParams: PageProps<'/[locale]/catalog'>['searchParams'];
}

async function Results({ locale, searchParams }: ResultsProps) {
  const { q, page } = await searchParams;
  const initial = parseCatalogParams([q ?? []].flat(), [page ?? []].flat());
  const client = getQueryClient();
  await client.prefetchQuery(paleoQueries.genera(locale, { ...initial, pageSize }));
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <Catalog locale={locale} initial={initial} />
    </HydrationBoundary>
  );
}

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/catalog'>): Promise<{ title: string }> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Shell' });
  return { title: t('catalog') + ' — DinoWiki' };
}

export default async function CatalogPage({
  params,
  searchParams,
}: PageProps<'/[locale]/catalog'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Catalog' });
  return (
    <section className="catalog-page wide mx-auto px-5 py-10 sm:px-8 sm:py-14">
      <h1 className="heading-l mb-8">{t('title')}</h1>
      <Suspense
        fallback={
          <CatalogLoading
            placeholder={t('searchPlaceholder')}
            label={t('loading')}
            search={t('search')}
            results={t('results')}
          />
        }
      >
        <Results locale={locale} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
