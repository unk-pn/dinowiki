import { useQuery } from '@tanstack/react-query';
import {
  type ComponentProps,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import type { PaleoLanguage } from '@dinowiki/contracts';

import { navigationStart } from '@/i18n/navigation';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { catalogHref, type CatalogParams, pageSize, parseCatalogParams } from './params';

const positions = new Map<string, number>();
const positionKey = 'dinowikiCatalogEntry';

function currentParams() {
  const params = new URLSearchParams(location.search);
  return parseCatalogParams(params.getAll('q'), params.getAll('page'));
}

function entryKey(state: unknown) {
  if (
    state &&
    typeof state === 'object' &&
    Object.hasOwn(state, positionKey) &&
    positionKey in state &&
    typeof state[positionKey] === 'string'
  )
    return state[positionKey];
  return undefined;
}

interface CatalogNavigationOptions {
  locale: PaleoLanguage;
  initial: CatalogParams;
}

interface Selection {
  locale: PaleoLanguage;
  params: CatalogParams;
}

export function useCatalogNavigation({ locale, initial }: CatalogNavigationOptions) {
  const path = '/' + locale + '/catalog';
  const [params, setParams] = useState(initial);
  const [draft, setDraft] = useState(initial.q);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const editing = useRef(false);
  const composing = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const motion = useRef<{ kind: 'page' } | { kind: 'restore'; y: number } | null>(null);
  const entry = useRef('');
  const query = useQuery(paleoQueries.genera(locale, { ...params, pageSize }));

  // Record only committed keys. A pending navigation can be interrupted before its data arrives.
  const lastSuccess = useRef<Selection | undefined>(undefined);
  const [fallback, setFallback] = useState<Selection>();
  useEffect(() => {
    if (query.data) lastSuccess.current = { locale, params };
  }, [locale, params, query.data]);

  const previous = !query.data && fallback?.locale === locale ? fallback.params : undefined;
  // Keep the displayed page subscribed through errors, even beyond gcTime.
  const retained = useQuery({
    ...paleoQueries.genera(locale, { ...(previous ?? params), pageSize }),
    enabled: false,
    subscribed: !!previous,
  });
  const data = query.data ?? (previous ? retained.data : undefined);
  const visible = data ? { data, params: previous ?? params } : undefined;
  // A restored catalog may still hold an abandoned draft. Only adopt browser
  // edits that React has not already rendered into the controlled field.
  const connectSearch = useEffectEvent((next: CatalogParams) => {
    const value = search.current?.value;
    if (
      value !== undefined &&
      value !== draft &&
      next.q === initial.q &&
      next.page === initial.page
    ) {
      change(value);
    } else {
      setDraft(next.q);
    }
  });

  useLayoutEffect(() => {
    function readEntry() {
      const state: unknown = history.state;
      const key = entryKey(state);
      if (typeof key === 'string') return key;
      const next = crypto.getRandomValues(new Uint32Array(2)).join('-');
      history.replaceState(
        { ...(state && typeof state === 'object' ? state : {}), [positionKey]: next },
        ''
      );
      return next;
    }
    function sync(event?: PopStateEvent) {
      clearTimeout(timer.current);
      editing.current = false;
      composing.current = false;
      if (location.pathname !== path) return;
      entry.current = readEntry();
      const saved = positions.get(entry.current);
      motion.current = saved === undefined ? null : { kind: 'restore', y: saved };
      const next = currentParams();
      setFallback(lastSuccess.current);
      setParams(next);
      if (event) setDraft(next.q);
      else connectSearch(next);
    }
    function save() {
      if (
        location.pathname === path &&
        !motion.current &&
        entryKey(history.state) === entry.current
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
      if (action.kind === 'restore') {
        scrollTo({ top: action.y, behavior: 'instant' });
        const origin: unknown = history.state?.originGenus;
        if (typeof origin === 'string')
          document
            .querySelector<HTMLElement>('[data-catalog-genus="' + CSS.escape(origin) + '"]')
            ?.focus({ preventScroll: true });
        window.dispatchEvent(new window.Event('catalog-restored'));
      } else {
        heading.current?.focus({ preventScroll: true });
        heading.current?.scrollIntoView();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [params, query.data]);

  function navigate(next: CatalogParams, replace: boolean, reason: 'search' | 'page') {
    if (location.pathname !== path) return;
    const href = catalogHref(path, next);
    if (href === location.pathname + location.search && !location.hash) return;
    if (!motion.current) positions.set(entry.current, scrollY);
    const key = crypto.getRandomValues(new Uint32Array(2)).join('-');
    // Next.js copies its router state into entries created through the History API.
    history[replace ? 'replaceState' : 'pushState']({ [positionKey]: key }, '', href);
    if (replace) positions.delete(entry.current);
    entry.current = key;
    positions.set(key, scrollY);
    motion.current = reason === 'page' ? { kind: 'page' } : null;
    setFallback(lastSuccess.current);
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
  function paginate(event: ReactMouseEvent<HTMLAnchorElement>, next: CatalogParams) {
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

  function startComposition() {
    composing.current = true;
    clearTimeout(timer.current);
  }
  const searchProps = {
    ref: search,
    value: draft,
    onChange: (event) => change(event.currentTarget.value),
    onCompositionStart: startComposition,
    onCompositionUpdate: startComposition,
    onInputCapture({ nativeEvent }) {
      if ('isComposing' in nativeEvent && nativeEvent.isComposing === true) startComposition();
    },
    onCompositionEnd(event) {
      composing.current = false;
      change(event.currentTarget.value);
    },
    onBlur() {
      editing.current = false;
    },
  } satisfies ComponentProps<'input'>;

  return {
    path,
    visible,
    query,
    heading,
    searchProps,
    clear: () => change(''),
    paginate,
    submit() {
      if (!composing.current) {
        apply(draft);
        editing.current = false;
      }
    },
  };
}
