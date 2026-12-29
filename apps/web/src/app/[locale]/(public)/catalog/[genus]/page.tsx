import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { GenusRecord } from '@/features/genus';
import { routing } from '@/i18n/routing';
import { PaleoHttpError } from '@/shared/lib/paleo-api';
import { paleoQueries } from '@/shared/lib/paleo-queries';
import { getQueryClient } from '@/shared/lib/query-client';

// Resolve notFound before the response starts streaming.
export const instant = false;

type RecordProps = Pick<PageProps<'/[locale]/catalog/[genus]'>, 'params'>;

async function Record({ params }: RecordProps) {
  const { locale, genus } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  await connection();
  const client = getQueryClient();
  try {
    await Promise.all([
      client.fetchQuery(paleoQueries.genus(genus, locale)),
      client.prefetchQuery(paleoQueries.context(genus, locale)),
      client.prefetchQuery(paleoQueries.vocabulary(locale)),
      client.prefetchQuery(paleoQueries.metadata(locale)),
    ]);
  } catch (error) {
    if (error instanceof PaleoHttpError && error.status === 404 && error.code === 'not_found')
      notFound();
  }
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <GenusRecord key={genus} locale={locale} genus={genus} />
    </HydrationBoundary>
  );
}

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/catalog/[genus]'>): Promise<{ title: string }> {
  const { locale, genus } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Shell' });
  return { title: genus + ' — ' + t('catalog') + ' — DinoWiki' };
}

export default async function GenusPage({ params }: PageProps<'/[locale]/catalog/[genus]'>) {
  return (
    <article className="mx-auto w-full max-w-[75rem] px-[clamp(20px,4vw,48px)] max-[720px]:px-4">
      <Record params={params} />
    </article>
  );
}
