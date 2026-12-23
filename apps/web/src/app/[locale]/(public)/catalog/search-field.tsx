import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

export function SearchField({
  action,
  ...props
}: ComponentProps<'input'> & { action?: ReactNode }) {
  return (
    <div className="relative mt-2">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
      />
      <Input {...props} className="catalog-search-input" />
      {action && (
        <div className="absolute end-0 top-1/2 -translate-y-1/2">{action}</div>
      )}
    </div>
  );
}
