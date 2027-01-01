import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense, ViewTransition } from 'react';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { Evolution, prefetchTree } from '@/features/evolution';
import { routing } from '@/i18n/routing';
import { PageLoading } from '@/shared/components/ui/page-loading';
import { getQueryClient } from '@/shared/lib/query-client';

interface TreeProps {
  locale: PaleoLanguage;
  searchParams: PageProps<'/[locale]/evolution'>['searchParams'];
}
async function Tree({ locale, searchParams }: TreeProps) {
  const value = (await searchParams).genus;
  const genus = typeof value === 'string' ? value : '';
  const client = getQueryClient();
  const initial = await prefetchTree(client, locale, genus);
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <Evolution key={locale + genus} locale={locale} genus={genus} initial={initial} />
    </HydrationBoundary>
  );
}
export async function generateMetadata({ params }: PageProps<'/[locale]/evolution'>) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Shell' });
  return { title: t('evolution') + ' – DinoWiki' };
}
export default async function EvolutionPage({
  params,
  searchParams,
}: PageProps<'/[locale]/evolution'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Evolution' });
  return (
    <ViewTransition enter="evolution" exit="evolution" default="none">
      <Suspense fallback={<PageLoading label={t('loading')} />}>
        <section className="mx-auto px-5 py-5 sm:px-9 sm:py-12">
          <Tree locale={locale} searchParams={searchParams} />
        </section>
      </Suspense>
    </ViewTransition>
  );
}
