import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

import type { GenusSummary, ListGeneraResponse } from '@dinowiki/contracts';

import { announceNavigation, Link } from '@/i18n/navigation';
import { GenusImage } from '@/shared/components/paleo/genus-image';
import { TaxonName } from '@/shared/components/paleo/taxon-name';
import { Button } from '@/shared/components/ui/button';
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
      <Link
        href={'/catalog/' + encodeURIComponent(item.genus)}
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
          {work && (
            <>
              {work.author} · {work.rights.label}
            </>
          )}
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
      </Link>
    </li>
  );
}

interface PaginationProps {
  path: string;
  q: string;
  onPaginate: (event: MouseEvent<HTMLAnchorElement>, next: CatalogParams) => void;
}

interface PageArrowProps extends PaginationProps {
  direction: 'prev' | 'next';
  page: number;
  disabled: boolean;
}

function PageArrow({ direction, page, disabled, q, path, onPaginate }: PageArrowProps) {
  const t = useTranslations('Catalog');
  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;
  const label = t(direction);
  if (disabled) {
    return (
      <Button type="button" variant="ghost" size="icon" aria-label={label} disabled>
        <Icon aria-hidden="true" />
      </Button>
    );
  }
  const next = { q, page };
  return (
    <Button asChild variant="ghost" size="icon">
      <a
        aria-label={label}
        href={catalogHref(path, next)}
        onClick={(event) => onPaginate(event, next)}
      >
        <Icon aria-hidden="true" />
      </a>
    </Button>
  );
}

interface CatalogResultsProps extends PaginationProps {
  data: ListGeneraResponse;
  onClear: () => void;
}

export function CatalogResults({ data, onClear, ...pagination }: CatalogResultsProps) {
  const t = useTranslations('Catalog');
  const { q, path, onPaginate } = pagination;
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
      <nav
        className="mx-auto mt-7 grid w-full max-w-64 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2"
        aria-label={t('pagination')}
      >
        <PageArrow
          {...pagination}
          direction="prev"
          page={data.page - 1}
          disabled={data.page === 1}
        />
        <span className="caption text-center tabular-nums">
          {t('page', {
            page: data.page,
            totalPages: Math.ceil(data.total / pageSize),
          })}
        </span>

        <PageArrow
          {...pagination}
          direction="next"
          page={data.page + 1}
          disabled={data.page * pageSize >= data.total}
        />
      </nav>
    </>
  );
}
