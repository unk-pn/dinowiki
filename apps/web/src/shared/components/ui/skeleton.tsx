import { cn } from '@/shared/lib/utils';
interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div data-slot="skeleton" aria-hidden="true" className={cn('h-4 rounded-sm', className)} />
  );
}
