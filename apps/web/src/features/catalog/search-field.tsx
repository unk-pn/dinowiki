import { Search } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { Input } from '@/shared/components/ui/input';
import { cn } from '@/shared/lib/utils';

import styles from './catalog.module.css';

type SearchFieldProps = ComponentProps<'input'> & { action?: ReactNode };

export function SearchField({ action, className, ...props }: SearchFieldProps) {
  return (
    <div className="relative mt-2">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
      />
      <Input {...props} className={cn(styles.searchInput, className)} />
      {action && <div className="absolute end-0 top-1/2 -translate-y-1/2">{action}</div>}
    </div>
  );
}
