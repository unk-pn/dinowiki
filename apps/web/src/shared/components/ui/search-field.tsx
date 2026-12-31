import { Search, X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';

import { IconButton } from './icon-button';
import { Input } from './input';

interface ClearAction {
  clearLabel: string;
  onClear: () => void;
  value: string;
}
type SearchFieldProps = Omit<ComponentProps<'input'>, 'value'> & { hint?: ReactNode } & (
    ClearAction | { disabled: true; value?: string; onClear?: never; clearLabel?: never }
  );

export function SearchField({
  hint,
  className,
  value,
  clearLabel,
  onClear,
  ...props
}: SearchFieldProps) {
  return (
    <div className="relative w-full">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
      />
      <Input
        {...props}
        value={value}
        className={cn('ps-10 pe-11 text-base text-foreground', className)}
      />
      {value && !props.disabled && !props.readOnly && onClear && (
        <IconButton
          label={clearLabel}
          className="absolute end-0 top-1/2 size-10 -translate-y-1/2 focus-visible:-outline-offset-3"
          onClick={onClear}
        >
          <X aria-hidden="true" />
        </IconButton>
      )}
      {!value && hint && (
        <span
          className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        >
          {hint}
        </span>
      )}
    </div>
  );
}
