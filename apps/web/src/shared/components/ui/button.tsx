import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type * as React from 'react';

import { cn } from '@/shared/lib/utils';

const buttonVariants = cva(
  'ui-m inline-flex max-w-full items-center justify-center rounded-lg border border-transparent select-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground [&:not(:disabled)]:hover:bg-[color-mix(in_oklch,var(--primary),var(--foreground)_12%)] [&:not(:disabled)]:active:bg-[color-mix(in_oklch,var(--primary),var(--foreground)_20%)]',
        outline:
          'border-input [&:not(:disabled)]:hover:bg-muted [&:not(:disabled)]:active:bg-accent',
        secondary:
          'bg-secondary [&:not(:disabled)]:hover:bg-accent [&:not(:disabled)]:active:bg-border',
        ghost: '[&:not(:disabled)]:hover:bg-muted [&:not(:disabled)]:active:bg-accent',
        destructive:
          'border-current text-destructive [&:not(:disabled)]:hover:bg-card [&:not(:disabled)]:active:bg-muted',
        link: 'text-link',
      },
      size: {
        default: 'min-h-11 gap-2 px-4 py-2',
        xs: 'min-h-6 gap-1 px-2',
        sm: 'min-h-8 gap-1 px-3',
        lg: 'min-h-12 gap-2 px-5',
        icon: 'size-11',
        'icon-xs': 'size-6',
        'icon-sm': 'size-8',
        'icon-lg': 'size-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button };
