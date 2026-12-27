'use client';
import { Dialog as Primitive } from 'radix-ui';
import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';
export const Dialog = Primitive.Root;
export const DialogTrigger = Primitive.Trigger;
export const DialogClose = Primitive.Close;
export const DialogTitle = Primitive.Title;
export const DialogDescription = Primitive.Description;
type DialogContentProps = ComponentProps<typeof Primitive.Content> & { overlayClassName?: string };

export function DialogContent({ className, overlayClassName, ...props }: DialogContentProps) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className={cn('veil fixed inset-0 z-40 bg-black/45', overlayClassName)} />
      <Primitive.Content
        className={cn(
          'modal fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[min(28rem,90vw)] -translate-1/2 overflow-auto rounded-2xl bg-popover p-6 text-popover-foreground shadow-lg',
          className
        )}
        {...props}
      />
    </Primitive.Portal>
  );
}
