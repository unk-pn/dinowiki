'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { GenusReference, PaleoLanguage } from '@dinowiki/contracts';

import { Link } from '@/i18n/navigation';
import { TaxonName } from '@/shared/components/paleo/taxon-name';
import { Button } from '@/shared/components/ui/button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { getGenusImagery } from '@/shared/lib/genus-imagery';
import { PaleoHttpError } from '@/shared/lib/paleo-api';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { GenusFigure } from './genus-figure';

interface LoadingResultsProps {
  label: string;
}

function LoadingResults({ label }: LoadingResultsProps) {
  return (
    <div role="status" className="space-y-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-20" />
        ))}
      </div>
    </div>
  );
}

function httpLink(value: string | null): string | undefined {
  if (!value || !URL.canParse(value)) return;
  const url = new URL(value);
  if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  return undefined;
}

function formatReference(source: GenusReference) {
  const url =
    httpLink(source.url) ?? (source.doi ? 'https://doi.org/' + encodeURI(source.doi) : undefined);
  const citation = [
    source.authors,
    source.year,
    source.title,
    source.journal,
    source.book,
    source.volume,
    source.issue,
    source.pages,
    source.isbn,
  ]
    .filter((value) => value !== null && value !== '')
    .join(' · ');
  if (!citation && !url) return undefined;
  return { id: source.id, url, label: citation || source.doi || url };
}

interface GenusRecordProps {
  locale: PaleoLanguage;
  genus: string;
}

export function GenusRecord({ locale, genus }: GenusRecordProps) {
  const t = useTranslations('Catalog');
  const query = useQuery(paleoQueries.genus(genus, locale));
  const data = query.data;
  if (query.isPending) return <LoadingResults label={t('loading')} />;
  if (!data) {
    if (
      query.error instanceof PaleoHttpError &&
      query.error.status === 404 &&
      query.error.code === 'not_found'
    )
      return <h1 className="heading-m">{t('missingGenus')}</h1>;
    return (
      <div className="space-y-4">
        <p role="alert">{t('error')}</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          {t('retry')}
        </Button>
      </div>
    );
  }
  const work = getGenusImagery(data.genus);
  const references = data.references.map(formatReference).filter((source) => source !== undefined);
  return (
    <div className="space-y-6">
      <Link href="/catalog" className="text-link ui-m">
        {t('title')}
      </Link>
      <h1 className="display-s">
        <TaxonName displayName={data.displayName} genus={data.genus} />
      </h1>
      {work ? (
        <GenusFigure
          key={work.id}
          work={work}
          locale={locale}
          displayName={data.displayName}
          genus={data.genus}
        />
      ) : (
        <p className="caption text-muted-foreground">{t('imageMissing')}</p>
      )}
      <p className="body-m whitespace-pre-line">{data.description}</p>
      {references.length > 0 && (
        <section aria-labelledby="genus-references" className="space-y-3">
          <h2 className="heading-s" id="genus-references">
            {t('sources')}
          </h2>
          <ul className="body-s list-disc space-y-3 pl-5">
            {references.map((source) => (
              <li key={source.id}>
                {source.url ? (
                  <a className="text-link break-words" href={source.url}>
                    {source.label}
                  </a>
                ) : (
                  source.label
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
