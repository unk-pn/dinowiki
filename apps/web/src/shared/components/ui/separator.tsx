import { cn } from '@/shared/lib/utils';
interface SeparatorProps {
  decorative?: boolean;
  className?: string;
}

export function Separator({ decorative = true, className }: SeparatorProps) {
  return (
    <div
      role={decorative ? 'none' : 'separator'}
      className={cn('h-px w-full bg-border', className)}
    />
  );
}
