import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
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
  const client = getQueryClient();
  try {
    await client.fetchQuery(paleoQueries.genus(genus, locale));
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
    <article className="reading mx-auto px-5 py-10 sm:px-8 sm:py-14">
      <Record params={params} />
    </article>
  );
}
