import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

import type { GenusSummary, ListGeneraResponse } from '@dinowiki/contracts';

import { announceNavigation } from '@/i18n/navigation';
import { GenusImage } from '@/shared/components/paleo/genus-image';
import { GenusLink } from '@/shared/components/paleo/genus-link';
import { ImageCredits } from '@/shared/components/paleo/image-credits';
import { TaxonName } from '@/shared/components/paleo/taxon-name';
import { Button } from '@/shared/components/ui/button';
import { Pagination } from '@/shared/components/ui/pagination';
import { getGenusImagery } from '@/shared/lib/genus-imagery';
import { cn } from '@/shared/lib/utils';

import styles from './catalog.module.css';
import { catalogHref, type CatalogParams, pageSize } from './params';

interface CatalogCardProps {
  item: GenusSummary;
}

function CatalogCard({ item }: CatalogCardProps) {
  const t = useTranslations('Catalog');
  const work = getGenusImagery(item.genus);
  return (
    <li>
      <GenusLink
        variant="unstyled"
        genus={item.genus}
        data-catalog-genus={item.genus}
        onNavigate={() => {
          history.replaceState({ ...history.state, originGenus: item.genus }, '');
          announceNavigation();
        }}
        className={cn(styles.card, styles.cell)}
      >
        <span className={styles.cardMedia}>
          {work ? (
            <GenusImage key={work.id} work={work} />
          ) : (
            <span className="caption text-muted-foreground" data-image-missing>
              {t('imageMissing')}
            </span>
          )}
        </span>
        <span className={cn(styles.cardCredit, 'caption text-muted-foreground')}>
          {work && <ImageCredits work={work} variant="card" />}
        </span>
        <span className={styles.cardDetails}>
          <span className="heading-s">
            <TaxonName
              primaryClassName={cn(styles.directionalUnderline)}
              genus={item.genus}
              displayName={item.displayName}
            />
          </span>
          {item.classification.parent.displayName && (
            <span className="caption mt-2 block text-muted-foreground">
              {item.classification.parent.displayName}
            </span>
          )}
        </span>
      </GenusLink>
    </li>
  );
}

interface CatalogResultsProps {
  path: string;
  q: string;
  onPaginate: (event: MouseEvent<HTMLAnchorElement>, next: CatalogParams) => void;
  data: ListGeneraResponse;
  onClear: () => void;
}

export function CatalogResults({ data, onClear, q, path, onPaginate }: CatalogResultsProps) {
  const t = useTranslations('Catalog');

  if (data.items.length === 0) {
    if (data.total > 0) {
      const next = { q, page: 1 };
      return (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p>{t('unavailable')}</p>
          <Button asChild variant="outline">
            <a href={catalogHref(path, next)} onClick={(event) => onPaginate(event, next)}>
              {t('first')}
            </a>
          </Button>
        </div>
      );
    }
    return (
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <p>{t('empty')}</p>
        {q && (
          <Button variant="outline" type="button" onClick={onClear}>
            {t('clear')}
          </Button>
        )}
      </div>
    );
  }
  return (
    <>
      <ul className={cn(styles.grid, 'mt-4')}>
        {data.items.map((item) => (
          <CatalogCard key={item.genus} item={item} />
        ))}
      </ul>
      <Pagination
        page={data.page}
        totalPages={Math.ceil(data.total / pageSize)}
        navigation={{
          hrefForPage: (page) => catalogHref(path, { q, page }),
          onNavigate: (event, page) => onPaginate(event, { q, page }),
        }}
      />
    </>
  );
}
