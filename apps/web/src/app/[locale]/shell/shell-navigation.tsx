import { BookOpen, CalendarDays, Columns2, GitFork, House, Map, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/navigation';
import { cn } from '@/shared/lib/utils';

const icons = {
  home: House,
  catalog: BookOpen,
  evolution: GitFork,
  periods: CalendarDays,
  map: Map,
  comparison: Columns2,
};
export interface Entry {
  href?: string;
  label: string;
  icon: keyof typeof icons;
}

type Placement = 'topbar' | 'drawer';
interface NavigationProps {
  placement: Placement;
  entries: readonly Entry[];
  locale: string;
  path: string;
  hash: string;
  preview: boolean;
  onNavigate: (href: string) => void;
}
type NavigationItemProps = Omit<NavigationProps, 'entries' | 'preview'> & { entry: Entry };

function getAriaCurrent(
  { href, icon }: Entry,
  path: string,
  hash: string
): 'location' | 'page' | undefined {
  if (!href) return undefined;
  if (href.startsWith('#')) return (hash || '#palette') === href ? 'location' : undefined;
  if (path === href || (icon === 'catalog' && path.startsWith(href + '/'))) return 'page';
  return undefined;
}

function NavigationItem({ placement, entry, locale, path, hash, onNavigate }: NavigationItemProps) {
  const topbar = placement === 'topbar';
  const { href, icon, label } = entry;
  const Icon = icons[icon];
  const anchor = href?.startsWith('#');
  const layout = topbar
    ? 'ui-m flex min-h-11 items-center rounded-sm text-center'
    : 'ui-m flex min-h-11 items-center gap-3 rounded-lg px-3';
  const ariaCurrent = getAriaCurrent(entry, path, hash);
  const props = {
    className: cn(
      layout,
      topbar
        ? 'hover:underline aria-[current]:font-semibold aria-[current]:text-brand-text aria-[current]:underline'
        : 'hover:bg-sidebar-accent aria-[current]:bg-brand-subtle aria-[current]:text-brand-text'
    ),
    'aria-current': ariaCurrent,
  };
  const content = (
    <>
      {!topbar && <Icon size={20} className="shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </>
  );
  if (!href)
    return (
      <span
        role="link"
        aria-disabled="true"
        className={cn(layout, 'cursor-not-allowed text-muted-foreground')}
      >
        {content}
      </span>
    );
  if (anchor)
    return (
      <a href={href} {...props}>
        {content}
      </a>
    );
  return (
    <Link
      href={href.slice(locale.length + 1) || '/'}
      {...props}
      onNavigate={() => onNavigate(href)}
    >
      {content}
    </Link>
  );
}

export function Navigation({ entries, preview, ...itemProps }: NavigationProps) {
  const t = useTranslations('Shell');
  const topbar = itemProps.placement === 'topbar';
  return (
    <nav
      aria-label={t('navigation')}
      className={topbar ? 'min-w-0' : 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-4'}
    >
      {preview && !topbar && (
        <div className="mb-3 flex items-center gap-2 px-3 text-muted-foreground">
          <Search size={18} aria-hidden="true" />
          <span>{t('search')}</span>
        </div>
      )}
      <ul className={topbar ? 'flex flex-wrap justify-center gap-x-6 gap-y-1' : 'space-y-1'}>
        {entries.map((entry) => (
          <li key={entry.icon} className={topbar ? 'min-w-0 wrap-anywhere' : undefined}>
            <NavigationItem entry={entry} {...itemProps} />
          </li>
        ))}
      </ul>
    </nav>
  );
}
