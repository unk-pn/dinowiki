import { Label } from '@/shared/components/ui/label';
import { Skeleton } from '@/shared/components/ui/skeleton';

import { pageSize } from './params';
import { SearchField } from './search-field';

export function CatalogSkeleton() {
  return (
    <ul className="catalog-grid mt-4" aria-hidden="true">
      {Array.from({ length: pageSize }, (_, index) => (
        <li key={index}>
          <div className="catalog-cell">
            <Skeleton className="catalog-card-media h-auto" />
            <div className="catalog-card-credit caption">
              <Skeleton className="h-3 w-2/3" />
            </div>
            <div className="catalog-card-details">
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
  results: string;
}

export function CatalogLoading({ label, search, results }: CatalogLoadingProps) {
  return (
    <>
      <div className="reading mb-8">
        <Label htmlFor="catalog-search-loading">{search}</Label>
        <SearchField id="catalog-search-loading" disabled />
      </div>
      <h2 className="heading-m">{results}</h2>
      <div className="catalog-status caption mt-2 text-muted-foreground" role="status">
        {label}
      </div>
      <CatalogSkeleton />
    </>
  );
}
