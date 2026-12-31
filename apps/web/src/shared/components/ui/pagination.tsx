import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

import { Button } from './button';

interface LinkNavigation {
  hrefForPage: (page: number) => string;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, page: number) => void;
}
interface LocalNavigation {
  onPageChange: (page: number) => void;
}
type Navigation = LinkNavigation | LocalNavigation;
interface PaginationProps {
  page: number;
  totalPages: number;
  navigation: Navigation;
}
interface PageArrowProps {
  navigation: Navigation;
  target: number;
  disabled: boolean;
  direction: 'prev' | 'next';
  label: string;
}

function PageArrow({ navigation, target, disabled, direction, label }: PageArrowProps) {
  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;
  if (!disabled && 'hrefForPage' in navigation) {
    return (
      <Button asChild variant="ghost" size="icon">
        <a
          aria-label={label}
          href={navigation.hrefForPage(target)}
          onClick={(event) => navigation.onNavigate(event, target)}
        >
          <Icon aria-hidden="true" />
        </a>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        if ('onPageChange' in navigation) navigation.onPageChange(target);
      }}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}

export function Pagination({ page, totalPages, navigation }: PaginationProps) {
  const t = useTranslations('Pagination');
  return (
    <nav
      className="mx-auto mt-7 grid w-full max-w-64 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2"
      aria-label={t('label')}
    >
      <PageArrow
        navigation={navigation}
        direction="prev"
        target={page - 1}
        disabled={page <= 1}
        label={t('prev')}
      />
      <span
        className="caption text-center tabular-nums"
        role={'onPageChange' in navigation ? 'status' : undefined}
      >
        {t('page', { page, totalPages })}
      </span>
      <PageArrow
        navigation={navigation}
        direction="next"
        target={page + 1}
        disabled={page >= totalPages}
        label={t('next')}
      />
    </nav>
  );
}
