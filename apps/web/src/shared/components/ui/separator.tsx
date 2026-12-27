import { cn } from '@/shared/lib/utils';
export function Separator({
  decorative = true,
  className,
}: {
  decorative?: boolean;
  className?: string;
}) {
  return (
    <div
      role={decorative ? 'none' : 'separator'}
      className={cn('h-px w-full bg-border', className)}
    />
  );
}
