import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import {
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

import type { PaleoLanguage, TaxaResponse } from '@dinowiki/contracts';

import { RetryButton } from '@/shared/components/ui/retry-button';
import { SearchField } from '@/shared/components/ui/search-field';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { styles as s } from './styles';

interface SearchProps {
  locale: PaleoLanguage;
  choose: (hit: TaxaResponse['items'][number]) => void;
}
export function Search({ locale, choose }: SearchProps) {
  const t = useTranslations('Evolution');
  const catalog = useTranslations('Catalog');
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.key !== '/' ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.target instanceof HTMLInputElement ||
        !field.current?.getClientRects().length
      )
        return;
      event.preventDefault();
      field.current.focus();
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  const [input, change] = useState('');
  const [query, search] = useState('');
  const [active, highlight] = useState(0);
  const [open, show] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => search(input.trim()), 160);
    return () => clearTimeout(timer);
  }, [input]);
  const result = useQuery({ ...paleoQueries.taxa(query, locale), enabled: !!query && open });
  const items = result.data?.items ?? [];
  const expanded = open && !!input.trim();
  const loading = input.trim() !== query || result.isPending;
  function pick(i: number) {
    if (loading || !items[i]) return;
    choose(items[i]);
    show(false);
    change('');
  }
  function handleClear() {
    change('');
    highlight(0);
    show(false);
  }
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    change(event.currentTarget.value);
    show(true);
    highlight(0);
  }
  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      show(false);
      return;
    }
    if (event.key === 'Enter' && expanded) {
      pick(active);
      return;
    }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && items.length) {
      event.preventDefault();
      show(true);
      const next = (active + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      highlight(next);
      document.getElementById('hit-' + next)?.scrollIntoView({ block: 'nearest' });
    }
  }
  return (
    <div
      className={s.search}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
    >
      <SearchField
        hint={<kbd>/</kbd>}
        clearLabel={catalog('clear')}
        onClear={handleClear}
        ref={field}
        role="combobox"
        aria-label={t('search')}
        aria-expanded={expanded}
        aria-controls="taxa"
        aria-autocomplete="list"
        aria-activedescendant={expanded && !loading && items[active] ? 'hit-' + active : undefined}
        value={input}
        placeholder={t('search')}
        onChange={handleChange}
        onFocus={() => show(true)}
        onKeyDown={handleKeyDown}
      />
      <div className={s.popup} hidden={!expanded}>
        <div role="status">
          {loading ? (
            t('loading')
          ) : result.isError ? (
            <RetryButton onRetry={() => void result.refetch()}>
              {t('error')} {t('retry')}
            </RetryButton>
          ) : !items.length ? (
            t('empty')
          ) : null}
        </div>
        <div id="taxa" role="listbox" aria-label={t('search')}>
          {!loading &&
            items.map((hit, i) => (
              <button
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={i === active}
                id={'hit-' + i}
                key={hit.key}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(i)}
              >
                <span>
                  {hit.key} {hit.displayName !== hit.key && hit.displayName}
                </span>
                <small>{hit.rank ?? t(hit.kind)}</small>
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
