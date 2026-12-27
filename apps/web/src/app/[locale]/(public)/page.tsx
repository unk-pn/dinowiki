import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { routing } from '@/i18n/routing';
import { paleoQueries } from '@/shared/lib/paleo-queries';
import { getQueryClient } from '@/shared/lib/query-client';

import { DinoPreview } from '../dino-preview';

const genus = 'Therizinosaurus';

interface PreviewProps {
  locale: PaleoLanguage;
}

async function Preview({ locale }: PreviewProps) {
  await connection();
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
  return { title: t('home') + ' — DinoWiki' };
}

export default async function PreviewPage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Preview' });

  return (
    <article className="mx-auto flex w-full max-w-[46.5rem] flex-col gap-8 px-5 py-10 sm:px-8 sm:py-14">
      <header className="flex flex-col gap-5 border-b pb-5">
        <h1 className="heading-m">{t('heading')}</h1>
      </header>
      <Suspense
        fallback={
          <p role="status" className="text-sm text-muted-foreground">
            {t('loading', { genus })}
          </p>
        }
      >
        <Preview locale={locale} />
      </Suspense>
    </article>
  );
}
