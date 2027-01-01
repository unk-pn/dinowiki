'use client';
import { Search, X } from 'lucide-react';
import { type ComponentProps, type ReactNode, useImperativeHandle, useRef } from 'react';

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
  ref,
  hint,
  className,
  value,
  clearLabel,
  onClear,
  ...props
}: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle<HTMLInputElement | null, HTMLInputElement | null>(
    ref,
    () => input.current,
    []
  );

  function handleClear() {
    input.current?.focus();
    onClear?.();
  }

  return (
    <div className="relative w-full">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={input}
        type="text"
        inputMode="search"
        {...props}
        value={value}
        className={cn('ps-10 pe-11 text-base text-foreground', className)}
      />
      {value && !props.disabled && !props.readOnly && onClear && (
        <IconButton
          label={clearLabel}
          className="absolute end-0 top-1/2 size-10 -translate-y-1/2 focus-visible:-outline-offset-3"
          onClick={handleClear}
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
