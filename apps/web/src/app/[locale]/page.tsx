import { Link } from '@/i18n/navigation';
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
import { ThemeSelect } from './theme-select';
import { TyrannosaurusPreview } from './tyrannosaurus-preview';

const languageNames = { en: 'English', ru: 'Русский' };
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
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-14">
      <header className="flex flex-col gap-5 border-b pb-5">
        <h1 className="text-2xl font-semibold">{t('heading')}</h1>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label={t('language')}
            className="flex items-center gap-4 text-sm"
          >
            {routing.locales.map((language) => (
              <Link
                key={language}
                href="/"
                locale={language}
                lang={language}
                hrefLang={language}
                aria-current={language === locale ? 'page' : undefined}
                className="rounded-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:underline"
              >
                {languageNames[language]}
              </Link>
            ))}
          </nav>
          <ThemeSelect />
        </div>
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
