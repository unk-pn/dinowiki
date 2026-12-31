import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/shared/components/ui/button';

interface PaginationProps {
  page: number;
  totalPages: number;
  label: string;
  previousLabel: string;
  nextLabel: string;
  status: string;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  label,
  previousLabel,
  nextLabel,
  status,
  onPageChange,
}: PaginationProps) {
  if (totalPages < 2) return null;
  return (
    <nav
      className="mx-auto mt-7 grid w-full max-w-64 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2"
      aria-label={label}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={previousLabel}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      <span className="caption text-center tabular-nums" role="status">
        {status}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={nextLabel}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </nav>
  );
}
