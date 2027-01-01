import { useTranslations } from 'next-intl';
import { type ChangeEvent, useRef, useState } from 'react';

import type { PeriodsData } from '@dinowiki/contracts';

import { GenusLink } from '@/shared/components/paleo/genus-link';
import { Pagination } from '@/shared/components/ui/pagination';
import { SearchField } from '@/shared/components/ui/search-field';

const pageSize = 12;

function normalizeName(s: string) {
  return s.trim().toLowerCase().replaceAll('ё', 'е');
}

interface FaunaProps {
  all: PeriodsData['genera'];
  id: string;
}

export function Fauna({ all, id }: FaunaProps) {
  const t = useTranslations('Periods');
  const catalog = useTranslations('Catalog');
  const [page, setPage] = useState(1);
  const results = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState('');
  const term = normalizeName(filter);
  const matches = all.filter((x) =>
    [x.name, x.displayName].some((n) => normalizeName(n).includes(term))
  );
  const totalPages = Math.ceil(matches.length / pageSize);
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setFilter(event.currentTarget.value);
    setPage(1);
  }
  function handleClear() {
    setFilter('');
    setPage(1);
  }
  return (
    <div className="b-inside">
      <p className="b-evidence">{t('evidence')}</p>
      {all.length > 0 && (
        <div className="b-search">
          <SearchField
            role="searchbox"
            aria-label={t('filter')}
            placeholder={t('filter')}
            value={filter}
            onChange={handleChange}
            clearLabel={catalog('clear')}
            onClear={handleClear}
          />
        </div>
      )}
      <div id="b-results" ref={results}>
        {matches.slice((page - 1) * pageSize, page * pageSize).map((g) => (
          <GenusLink
            variant="unstyled"
            className="b-row"
            prefetch={false}
            key={g.name}
            genus={g.name}
          >
            <em lang="la">{g.name}</em>
            <span>{t('records', { n: g.records[id] ?? 0 })} →</span>
          </GenusLink>
        ))}
        {!matches.length && (
          <p role="status" className="b-evidence">
            {all.length ? t('empty') : t('none')}
          </p>
        )}
        {totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            navigation={{
              onPageChange: (next) => {
                setPage(next);
                requestAnimationFrame(() => {
                  const first = results.current?.querySelector('a');
                  first?.focus({ preventScroll: true });
                  first?.scrollIntoView({ block: 'start' });
                });
              },
            }}
          />
        )}
      </div>
    </div>
  );
}
