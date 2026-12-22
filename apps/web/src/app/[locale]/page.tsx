import { routing } from '@/i18n/routing';
import { paleoQueries } from '@/lib/paleo-queries';
import { getQueryClient } from '@/lib/query-client';
import type { PaleoLanguage } from '@dinowiki/contracts';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { Preferences } from './preferences';
import { TyrannosaurusPreview } from './tyrannosaurus-preview';

const genus = 'Tyrannosaurus';

async function Preview({ locale }: { locale: PaleoLanguage }) {
  await connection();
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery(paleoQueries.genus(genus, locale));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TyrannosaurusPreview genus={genus} locale={locale} />
    </HydrationBoundary>
  );
}

export default async function PreviewPage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Preview' });

  return (
    <main className="mx-auto flex w-full max-w-[46.5rem] flex-col gap-8 px-5 py-10 sm:px-8 sm:py-14">
      <header className="flex flex-col gap-5 border-b pb-5">
        <h1 className="heading-m">{t('heading')}</h1>
        <Preferences locale={locale} href="/" />
      </header>
      <Suspense
        fallback={
          <p role="status" className="text-sm text-muted-foreground">
            {t('loading')}
          </p>
        }
      >
        <Preview locale={locale} />
      </Suspense>
    </main>
  );
}
