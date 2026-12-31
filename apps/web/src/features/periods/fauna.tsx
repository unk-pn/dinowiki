import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import type { PeriodsData } from '@dinowiki/contracts';

import { Link } from '@/i18n/navigation';
import { Pagination } from '@/shared/components/pagination';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';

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
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState('');
  const term = normalizeName(filter);
  const matches = all.filter((x) =>
    [x.name, x.displayName].some((n) => normalizeName(n).includes(term))
  );
  const totalPages = Math.ceil(matches.length / pageSize);
  return (
    <div className="b-inside">
      <p className="b-evidence">{t('evidence')}</p>
      {all.length > 0 && (
        <div className="b-search relative">
          <Input
            ref={search}
            className="b-filter pe-11"
            type="text"
            role="searchbox"
            inputMode="search"
            aria-label={t('filter')}
            placeholder={t('filter')}
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
          />
          {filter && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  className="absolute inset-e-0 top-1/2 size-10 -translate-y-1/2 focus-visible:-outline-offset-3"
                  variant="ghost"
                  size="icon"
                  aria-label={catalog('clear')}
                  onClick={() => {
                    setFilter('');
                    setPage(1);
                    search.current?.focus();
                  }}
                >
                  <X aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{catalog('clear')}</TooltipContent>
            </Tooltip>
          )}
        </div>
      )}
      <div id="b-results" ref={results}>
        {matches.slice((page - 1) * pageSize, page * pageSize).map((g) => (
          <Link
            className="b-row"
            prefetch={false}
            key={g.name}
            href={'/catalog/' + encodeURIComponent(g.name)}
          >
            <em lang="la">{g.name}</em>
            <span>{t('records', { n: g.records[id] ?? 0 })} →</span>
          </Link>
        ))}
        {!matches.length && (
          <p role="status" className="b-evidence">
            {all.length ? t('empty') : t('none')}
          </p>
        )}
        <Pagination
          page={page}
          totalPages={totalPages}
          label={catalog('pagination')}
          previousLabel={catalog('prev')}
          nextLabel={catalog('next')}
          status={catalog('page', { page, totalPages })}
          onPageChange={(next) => {
            setPage(next);
            requestAnimationFrame(() => {
              const first = results.current?.querySelector('a');
              first?.focus({ preventScroll: true });
              first?.scrollIntoView({ block: 'start' });
            });
          }}
        />
      </div>
    </div>
  );
}
