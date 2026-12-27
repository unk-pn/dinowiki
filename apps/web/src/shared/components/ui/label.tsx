import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';
type LabelProps = ComponentProps<'label'>;

export function Label({ className, ...props }: LabelProps) {
  return <label className={cn('ui-m', className)} {...props} />;
}
