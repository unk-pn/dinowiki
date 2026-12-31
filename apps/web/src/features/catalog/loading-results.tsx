import { Label } from '@/shared/components/ui/label';
import { SearchField } from '@/shared/components/ui/search-field';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { cn } from '@/shared/lib/utils';

import styles from './catalog.module.css';
import { pageSize } from './params';

export function CatalogSkeleton() {
  return (
    <ul className={cn(styles.grid, 'mt-4')} aria-hidden="true">
      {Array.from({ length: pageSize }, (_, index) => (
        <li key={index}>
          <div className={styles.cell}>
            <Skeleton className={cn(styles.cardMedia, 'h-auto')} />
            <div className={cn(styles.cardCredit, 'caption')}>
              <Skeleton className="h-3 w-2/3" />
            </div>
            <div className={styles.cardDetails}>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="mt-2 h-3 w-1/2" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

interface CatalogLoadingProps {
  label: string;
  search: string;
  placeholder: string;
  results: string;
}

export function CatalogLoading({ label, search, results, placeholder }: CatalogLoadingProps) {
  return (
    <>
      <div className="reading mb-8">
        <Label htmlFor="catalog-search-loading">{search}</Label>
        <div className="mt-2">
          <SearchField id="catalog-search-loading" placeholder={placeholder} disabled />
        </div>
      </div>
      <h2 className="heading-m">{results}</h2>
      <div className={cn(styles.status, 'caption mt-2 text-muted-foreground')} role="status">
        {label}
      </div>
      <CatalogSkeleton />
    </>
  );
}
