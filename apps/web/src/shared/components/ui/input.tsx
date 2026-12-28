import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';
type InputProps = ComponentProps<'input'>;

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn('control w-full min-w-0 read-only:bg-muted disabled:opacity-60', className)}
      {...props}
    />
  );
}
