import { Skeleton } from './skeleton';

interface PageLoadingProps {
  label: string;
}

export function PageLoading({ label }: PageLoadingProps) {
  return (
    <div role="status" className="px-5 py-5 sm:px-9 sm:py-12">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <p className="caption text-muted-foreground">{label}</p>
        <Skeleton className="h-10 w-2/5" />
        <Skeleton className="w-3/5" />
        <Skeleton className="mt-8 h-[clamp(16rem,45vh,32rem)]" />
      </div>
    </div>
  );
}
