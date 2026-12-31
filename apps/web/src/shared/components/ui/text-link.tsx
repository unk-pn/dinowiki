import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

type TextLinkProps = ComponentProps<'a'> & { asChild?: boolean };

export function TextLink({ asChild = false, className, ...props }: TextLinkProps) {
  const Element = asChild ? Slot.Root : 'a';
  return <Element {...props} className={cn('text-link', className)} />;
}
