'use client';

import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { PaleoHttpError } from '@/lib/paleo-api';
import { paleoQueries } from '@/lib/paleo-queries';
import type { GenusReference, PaleoLanguage } from '@dinowiki/contracts';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { LoadingResults } from '../loading-results';
import { TaxonName } from '../taxon-name';
import { getGenusImagery } from '@/lib/genus-imagery';
import { GenusFigure } from './genus-figure';

function httpLink(value: string | null): string | undefined {
  if (!value || !URL.canParse(value)) return;
  const url = new URL(value);
  if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  return undefined;
}

function Reference({ source }: { source: GenusReference }) {
  const url =
    httpLink(source.url) ??
    (source.doi ? 'https://doi.org/' + encodeURI(source.doi) : undefined);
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
    .filter(Boolean)
    .join(' · ');
  if (!citation && !url) return null;
  return (
    <li>
      {url ? (
        <a className="text-link break-words" href={url}>
          {citation || source.doi || url}
        </a>
      ) : (
        citation
      )}
    </li>
  );
}

export function GenusRecord({
  locale,
  genus,
}: {
  locale: PaleoLanguage;
  genus: string;
}) {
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
  const references = data.references.filter((source) =>
    [
      source.title,
      source.authors,
      source.year,
      source.journal,
      source.book,
      source.volume,
      source.issue,
      source.pages,
      source.doi,
      source.isbn,
      httpLink(source.url),
    ].some(Boolean)
  );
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
              <Reference key={source.id} source={source} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
