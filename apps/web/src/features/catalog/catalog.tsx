'use client';

import { X } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { Button } from '@/shared/components/ui/button';
import { Label } from '@/shared/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/lib/utils';

import styles from './catalog.module.css';
import { CatalogResults } from './catalog-results';
import { CatalogSkeleton } from './loading-results';
import type { CatalogParams } from './params';
import { SearchField } from './search-field';
import { useCatalogNavigation } from './use-catalog-navigation';

interface CatalogProps {
  locale: PaleoLanguage;
  initial: CatalogParams;
}

export function Catalog({ locale, initial }: CatalogProps) {
  const t = useTranslations('Catalog');
  const format = useFormatter();

  const {
    path,
    visible,
    query,
    heading,
    search,
    draft,
    change,
    clear,
    paginate,
    submit,
    startComposition,
    endComposition,
    finishEditing,
  } = useCatalogNavigation({ locale, initial });
  return (
    <>
      <form
        className="reading mb-8"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Label htmlFor="catalog-search">{t('search')}</Label>
        <SearchField
          ref={search}
          id="catalog-search"
          placeholder={t('searchPlaceholder')}
          value={draft}
          onChange={(event) => change(event.currentTarget.value)}
          onCompositionStart={startComposition}
          onCompositionUpdate={startComposition}
          onInputCapture={({ nativeEvent }) => {
            if ('isComposing' in nativeEvent && nativeEvent.isComposing === true)
              startComposition();
          }}
          onCompositionEnd={(event) => endComposition(event.currentTarget.value)}
          onBlur={finishEditing}
          action={
            draft ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn(styles.clear, 'size-10')}
                    type="button"
                    aria-label={t('clear')}
                    onClick={clear}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('clear')}</TooltipContent>
              </Tooltip>
            ) : undefined
          }
        />
      </form>
      <section aria-labelledby="catalog-results">
        <h2 id="catalog-results" ref={heading} tabIndex={-1} className="heading-m">
          {t('results')}
        </h2>
        <div className={cn(styles.status, 'mt-2')}>
          <div role="status" className="caption text-muted-foreground">
            {visible && (
              <span className="block">
                {t('count', { count: format.number(visible.data.total) })}
              </span>
            )}
            {query.isFetching && (
              <span className="block">{t(visible ? 'updating' : 'loading')}</span>
            )}
          </div>
          {query.isError && (
            <div className="flex items-center gap-2">
              <p role="alert" className="caption">
                {t('error')}
              </p>
              <Button variant="outline" type="button" onClick={() => void query.refetch()}>
                {t('retry')}
              </Button>
            </div>
          )}
        </div>
        {!visible && query.isPending && <CatalogSkeleton />}

        {visible && (
          <CatalogResults
            data={visible.data}
            q={visible.params.q}
            path={path}
            onPaginate={paginate}
            onClear={clear}
          />
        )}
      </section>
    </>
  );
}
