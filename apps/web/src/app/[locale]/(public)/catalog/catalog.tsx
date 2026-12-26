'use client';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Link, navigationStart, announceNavigation } from '@/i18n/navigation';
import { getGenusImagery } from '@/lib/genus-imagery';
import { paleoQueries } from '@/lib/paleo-queries';
import type { ListGeneraResponse, PaleoLanguage } from '@dinowiki/contracts';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { GenusImage } from './genus-image';
import { CatalogSkeleton } from './loading-results';
import {
  catalogHref,
  pageSize,
  parseCatalogParams,
  type CatalogParams,
} from './params';
import { SearchField } from './search-field';
import { TaxonName } from './taxon-name';

const positions = new Map<string, number>();
const positionKey = 'dinowikiCatalogEntry';

function currentParams() {
  const params = new URLSearchParams(location.search);
  return parseCatalogParams(params.getAll('q'), params.getAll('page'));
}

export function Catalog({
  locale,
  initial,
}: {
  locale: PaleoLanguage;
  initial: CatalogParams;
}) {
  const t = useTranslations('Catalog');
  const format = useFormatter();
  const path = '/' + locale + '/catalog';
  const [params, setParams] = useState(initial);
  const [draft, setDraft] = useState(initial.q);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const editing = useRef(false);
  const composing = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const motion = useRef<
    { kind: 'page' } | { kind: 'restore'; y: number } | null
  >(null);
  const entry = useRef('');
  const query = useQuery(paleoQueries.genera(locale, { ...params, pageSize }));
  const [previous, setPrevious] = useState<{
    data: ListGeneraResponse;
    params: CatalogParams;
  }>();
  if (query.data && query.data !== previous?.data)
    setPrevious({ data: query.data, params });
  const visible = query.data ? { data: query.data, params } : previous;

  useEffect(() => {
    function readEntry() {
      const key: unknown = history.state?.[positionKey];
      if (typeof key === 'string') return key;
      const next = crypto.getRandomValues(new Uint32Array(2)).join('-');
      history.replaceState({ ...history.state, [positionKey]: next }, '');
      return next;
    }
    function sync() {
      clearTimeout(timer.current);
      editing.current = false;
      composing.current = false;
      if (location.pathname !== path) return;
      entry.current = readEntry();
      const saved = positions.get(entry.current);
      motion.current =
        saved === undefined ? null : { kind: 'restore', y: saved };
      const next = currentParams();
      setParams(next);
      setDraft(next.q);
    }
    function save() {
      if (
        location.pathname === path &&
        !motion.current &&
        history.state?.[positionKey] === entry.current
      ) {
        positions.set(entry.current, scrollY);
      }
    }
    function leave() {
      save();
      clearTimeout(timer.current);
      editing.current = false;
    }
    sync();
    addEventListener('popstate', sync);
    addEventListener('scroll', save, { passive: true });
    addEventListener(navigationStart, leave);
    addEventListener('pagehide', leave);
    return () => {
      clearTimeout(timer.current);
      removeEventListener('popstate', sync);
      removeEventListener('scroll', save);
      removeEventListener(navigationStart, leave);
      removeEventListener('pagehide', leave);
    };
  }, [path]);

  useEffect(() => {
    if (!query.data || !motion.current) return;
    const action = motion.current;
    const frame = requestAnimationFrame(() => {
      if (motion.current !== action) return;
      motion.current = null;
      if (action.kind === 'restore')
        scrollTo({ top: action.y, behavior: 'instant' });
      else {
        heading.current?.focus({ preventScroll: true });
        heading.current?.scrollIntoView();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [params, query.data]);

  function navigate(
    next: CatalogParams,
    replace: boolean,
    reason: 'search' | 'page'
  ) {
    if (location.pathname !== path) return;
    const href = catalogHref(path, next);
    if (href === location.pathname + location.search && !location.hash) return;
    if (!motion.current) positions.set(entry.current, scrollY);
    const key = crypto.getRandomValues(new Uint32Array(2)).join('-');
    // Next.js copies its router state into entries created through the History API.
    history[replace ? 'replaceState' : 'pushState'](
      { [positionKey]: key },
      '',
      href
    );
    if (replace) positions.delete(entry.current);
    entry.current = key;
    positions.set(key, scrollY);
    motion.current = reason === 'page' ? { kind: 'page' } : null;
    setParams(next);
  }
  function apply(value: string, replace = editing.current) {
    clearTimeout(timer.current);
    if (location.pathname !== path) return;
    const q = value.trim().normalize('NFC');
    if (q === currentParams().q) return;
    navigate({ q, page: 1 }, replace, 'search');
    editing.current = true;
  }
  function change(value: string) {
    if (motion.current?.kind === 'page') motion.current = null;
    setDraft(value);
    clearTimeout(timer.current);
    if (composing.current) return;
    // A card can take focus before this edit commits, even when it opens elsewhere.
    const replace = editing.current;
    timer.current = setTimeout(() => apply(value, replace), 300);
  }
  function paginate(
    event: ReactMouseEvent<HTMLAnchorElement>,
    next: CatalogParams
  ) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    clearTimeout(timer.current);
    editing.current = false;
    setDraft(next.q);
    navigate(next, false, 'page');
  }
  function pageLink(label: string, page: number) {
    const next = { q: visible?.params.q ?? params.q, page };
    return (
      <Button asChild variant="outline">
        <a
          href={catalogHref(path, next)}
          onClick={(event) => paginate(event, next)}
        >
          {label}
        </a>
      </Button>
    );
  }

  function pageArrow(
    direction: 'prev' | 'next',
    page: number,
    disabled: boolean
  ) {
    const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;
    const label = t(direction);
    if (disabled) {
      return (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          disabled
        >
          <Icon aria-hidden="true" />
        </Button>
      );
    }
    const next = { q: visible?.params.q ?? params.q, page };
    return (
      <Button asChild variant="ghost" size="icon">
        <a
          aria-label={label}
          href={catalogHref(path, next)}
          onClick={(event) => paginate(event, next)}
        >
          <Icon aria-hidden="true" />
        </a>
      </Button>
    );
  }

  return (
    <>
      <form
        className="reading mb-8"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (!composing.current) {
            apply(draft);
            editing.current = false;
          }
        }}
      >
        <Label htmlFor="catalog-search">{t('search')}</Label>
        <SearchField
          ref={search}
          id="catalog-search"
          value={draft}
          onChange={(event) => change(event.currentTarget.value)}
          onCompositionStart={() => {
            composing.current = true;
            clearTimeout(timer.current);
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            change(event.currentTarget.value);
          }}
          onBlur={() => {
            editing.current = false;
          }}
          action={
            draft ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="catalog-clear size-10"
                    type="button"
                    aria-label={t('clear')}
                    onClick={() => {
                      search.current?.focus();
                      change('');
                    }}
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
        <h2
          id="catalog-results"
          ref={heading}
          tabIndex={-1}
          className="heading-m"
        >
          {t('results')}
        </h2>
        <div className="catalog-status mt-2">
          <div role="status" className="caption text-muted-foreground">
            {visible && (
              <span className="block">
                {t('count', { count: format.number(visible.data.total) })}
              </span>
            )}
            {query.isFetching && (
              <span className="block">
                {t(visible ? 'updating' : 'loading')}
              </span>
            )}
          </div>
          {query.isError && (
            <div className="flex items-center gap-2">
              <p role="alert" className="caption">
                {t('error')}
              </p>
              <Button
                variant="outline"
                type="button"
                onClick={() => void query.refetch()}
              >
                {t('retry')}
              </Button>
            </div>
          )}
        </div>
        {!visible && query.isPending && <CatalogSkeleton />}
        {visible &&
          (visible.data.items.length ? (
            <>
              <ul className="catalog-grid mt-4">
                {visible.data.items.map((item) => {
                  const work = getGenusImagery(item.genus);
                  return (
                    <li key={item.genus}>
                      <Link
                        href={'/catalog/' + encodeURIComponent(item.genus)}
                        onNavigate={announceNavigation}
                        className="catalog-card catalog-cell"
                      >
                        <span className="catalog-card-media">
                          {work ? (
                            <GenusImage key={work.id} work={work} />
                          ) : (
                            <span
                              className="caption text-muted-foreground"
                              data-image-missing
                            >
                              {t('imageMissing')}
                            </span>
                          )}
                        </span>
                        <span className="catalog-card-credit caption text-muted-foreground">
                          {work && (
                            <>
                              {work.author} · {work.rights.label}
                            </>
                          )}
                        </span>
                        <span className="catalog-card-details">
                          <span className="catalog-card-name heading-s">
                            <TaxonName
                              primaryClassName="catalog-directional-underline"
                              genus={item.genus}
                              displayName={item.displayName}
                            />
                          </span>
                          {item.classification?.parent?.displayName && (
                            <span className="caption mt-2 block text-muted-foreground">
                              {item.classification.parent.displayName}
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <nav
                className="mx-auto mt-7 grid w-full max-w-64 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2"
                aria-label={t('pagination')}
              >
                {pageArrow(
                  'prev',
                  visible.data.page - 1,
                  visible.data.page === 1
                )}
                <span className="caption text-center tabular-nums">
                  {t('page', {
                    page: visible.data.page,
                    totalPages: Math.ceil(visible.data.total / pageSize),
                  })}
                </span>
                {pageArrow(
                  'next',
                  visible.data.page + 1,
                  visible.data.page * pageSize >= visible.data.total
                )}
              </nav>
            </>
          ) : visible.data.total > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p>{t('unavailable')}</p>
              {pageLink(t('first'), 1)}
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p>{t('empty')}</p>
              {visible.params.q && (
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => {
                    search.current?.focus();
                    change('');
                  }}
                >
                  {t('clear')}
                </Button>
              )}
            </div>
          ))}
      </section>
    </>
  );
}
