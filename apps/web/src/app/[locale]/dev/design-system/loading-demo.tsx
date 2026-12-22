'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

export function LoadingDemo() {
  const t = useTranslations('Design');
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => setLoading(false), 2000);
    return () => window.clearTimeout(timer);
  }, [loading]);
  return (
    <div className="reading">
      <div className="flex flex-wrap items-center gap-4">
        <Button
          type="button"
          variant="outline"
          aria-disabled={loading}
          onClick={() => {
            if (!loading) setLoading(true);
          }}
        >
          {t('repeat')}
        </Button>
        <span className="caption text-muted-foreground" role="status">
          {loading ? t('wait') : t('ready')}
        </span>
      </div>
      <div className="mt-5 grid" aria-busy={loading}>
        {loading && (
          <div className="col-start-1 row-start-1 space-y-3 pt-1">
            <Skeleton className="h-5 w-48 max-w-full" />
            <Skeleton className="w-full" />
            <Skeleton className="w-4/5" />
          </div>
        )}
        <div
          className={cn(
            'col-start-1 row-start-1',
            loading
              ? 'invisible opacity-0'
              : 'motion-safe:transition-opacity motion-safe:duration-(--short) motion-safe:ease-(--enter)'
          )}
        >
          <p className="heading-s">{t('sample')}</p>
          <p className="body-m mt-2">
            {t.rich('prose', { i: (chunks) => <i>{chunks}</i> })}
          </p>
        </div>
      </div>
    </div>
  );
}
