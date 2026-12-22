import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'control w-full min-w-0 read-only:bg-muted disabled:opacity-60',
        className
      )}
      {...props}
    />
  );
}
