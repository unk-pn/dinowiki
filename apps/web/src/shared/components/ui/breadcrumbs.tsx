import { Link } from '@/i18n/navigation';

interface BreadcrumbsProps {
  label: string;
  items: ({ label: string; href: string } | { label: string; value: string })[];
  onSelect?: (value: string) => void;
  current: string;
  id?: string;
}

const actionClass =
  'font-medium text-foreground underline underline-offset-4 hover:text-brand-text focus-visible:text-brand-text';

export function Breadcrumbs({ label, items, current, id, onSelect }: BreadcrumbsProps) {
  return (
    <nav
      id={id}
      aria-label={label}
      className="caption flex min-h-6 flex-wrap items-center gap-x-[1em] text-muted-foreground"
    >
      {items.map((item) => (
        <span
          className="inline-flex min-h-6 items-center gap-x-[1em]"
          key={'href' in item ? item.href : item.value}
        >
          {'href' in item ? (
            <Link className={actionClass} href={item.href}>
              {item.label}
            </Link>
          ) : (
            <button className={actionClass} type="button" onClick={() => onSelect?.(item.value)}>
              {item.label}
            </button>
          )}
          <span aria-hidden="true">/</span>
        </span>
      ))}
      <span aria-current="page">{current}</span>
    </nav>
  );
}
