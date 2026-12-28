'use client';
import { Tooltip as Primitive } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';
export const Tooltip = Primitive.Root;
export const TooltipTrigger = Primitive.Trigger;
export const TooltipProvider = Primitive.Provider;
type TooltipContentProps = ComponentProps<typeof Primitive.Content>;

export function TooltipContent({ className, ...props }: TooltipContentProps) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        sideOffset={6}
        collisionPadding={12}
        className={cn(
          'tip caption z-50 max-w-[min(18rem,90vw)] rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md',
          className
        )}
        {...props}
      />
    </Primitive.Portal>
  );
}
