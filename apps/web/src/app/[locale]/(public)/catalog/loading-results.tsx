import { SearchField } from './search-field';
import { Label } from '@/components/ui/label';
import { pageSize } from './params';
import { Skeleton } from '@/components/ui/skeleton';

export function LoadingResults({ label }: { label: string }) {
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

export function CatalogLoading({
  label,
  search,
  results,
}: {
  label: string;
  search: string;
  results: string;
}) {
  return (
    <>
      <div className="reading mb-8">
        <Label htmlFor="catalog-search-loading">{search}</Label>
        <SearchField id="catalog-search-loading" disabled />
      </div>
      <h2 className="heading-m">{results}</h2>
      <div
        className="catalog-status caption mt-2 text-muted-foreground"
        role="status"
      >
        {label}
      </div>
      <CatalogSkeleton />
    </>
  );
}
