'use client';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '@/components/ui/tooltip';
import { Link } from '@/i18n/navigation';
import {
  BookOpen,
  CalendarDays,
  Columns2,
  GitFork,
  Globe,
  House,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useSearchParams } from 'next/navigation';
import { Dialog, DropdownMenu } from 'radix-ui';
import {
  Suspense,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { flushSync } from 'react-dom';

const icons = {
  home: House,
  catalog: BookOpen,
  evolution: GitFork,
  periods: CalendarDays,
  map: Map,
  comparison: Columns2,
};
const expandable = '(min-width: 1024px)';
function subscribe(callback: () => void) {
  const media = matchMedia(expandable);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
type Entry = { href: string; label: string; icon: keyof typeof icons };

function LocaleLink({
  path,
  lang,
  locale,
}: {
  path: string;
  lang: string;
  locale: string;
}) {
  const query = useSearchParams().toString();
  return (
    <DropdownMenu.Item asChild>
      <a
        href={path.replace(/^\/[^/]+/, '/' + lang) + (query ? '?' + query : '')}
        hrefLang={lang}
        lang={lang}
        aria-current={lang === locale ? 'true' : undefined}
        className="ui-m flex min-h-11 items-center rounded-md px-3 data-highlighted:bg-muted aria-[current]:text-brand-text"
      >
        {lang === 'ru' ? 'Русский' : 'English'}
      </a>
    </DropdownMenu.Item>
  );
}

export function Shell({
  locale,
  locales,
  entries,
  theme,
  preview,
  children,
}: {
  locale: string;
  locales: readonly string[];
  entries: Entry[];
  theme: ReactNode;
  preview: boolean;
  children: ReactNode;
}) {
  const t = useTranslations('Shell');
  const path = usePathname();
  const main = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const desktop = useRef<HTMLElement>(null);
  const shift = useRef<Animation | null>(null);
  const focusContent = useRef(false);
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState('');
  const canExpand = useSyncExternalStore(
    subscribe,
    () => matchMedia(expandable).matches,
    () => true
  );

  useEffect(() => {
    const media = matchMedia('(min-width: 768px)');
    const resize = () => {
      if (media.matches) setOpen(false);
    };
    media.addEventListener('change', resize);
    return () => media.removeEventListener('change', resize);
  }, []);
  useEffect(() => {
    if (!preview) return;
    const sync = () => setHash(location.hash);
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    sync();
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, [preview]);

  function toggle() {
    if (!matchMedia(expandable).matches) return;
    const root = document.documentElement;
    const compact = root.dataset.sidebar === 'compact';
    const content = body.current;
    const anchor = main.current?.firstElementChild ?? main.current;
    const before = anchor?.getBoundingClientRect().left;
    shift.current?.cancel();
    if (compact) delete root.dataset.sidebar;
    else root.dataset.sidebar = 'compact';
    try {
      localStorage.setItem(
        'dinowiki-sidebar',
        compact ? 'expanded' : 'compact'
      );
    } catch {}
    if (
      content &&
      anchor &&
      before !== undefined &&
      matchMedia('(prefers-reduced-motion: no-preference)').matches
    ) {
      const delta = before - anchor.getBoundingClientRect().left;
      shift.current = content.animate(
        [
          { transform: 'translateX(' + delta + 'px)' },
          { transform: 'translateX(0)' },
        ],
        { duration: 280, easing: 'cubic-bezier(.4,0,.2,1)' }
      );
    }
  }
  function closeForNavigation() {
    if (!open) return;
    focusContent.current = true;
    flushSync(() => setOpen(false));
  }
  function followPreviewAnchor(event: MouseEvent<HTMLDivElement>) {
    if (
      !preview ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    const fragment = link?.hash;
    if (!fragment) return;
    const target = document.getElementById(fragment.slice(1));
    if (!target) return;

    event.preventDefault();
    // Keep the App Router state on this entry so path-level Back can restore it.
    history.replaceState(history.state, '', fragment);
    setHash(fragment);
    closeForNavigation();
    if (target === main.current) target.focus({ preventScroll: true });
    target.scrollIntoView();
  }
  function nav() {
    return (
      <nav
        aria-label={t('navigation')}
        className="shell-nav min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-4"
      >
        {preview && (
          <div className="mb-3 flex items-center gap-2 px-3 text-muted-foreground">
            <Search size={18} aria-hidden="true" />
            <span className="shell-label">{t('search')}</span>
          </div>
        )}
        <ul className="space-y-1">
          {entries.map(({ href, label, icon }) => {
            const Icon = icons[icon];
            const current = href.startsWith('#')
              ? (hash || '#palette') === href
              : path === href ||
                (icon === 'catalog' && path.startsWith(href + '/'));
            const classes =
              'shell-link ui-m flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-sidebar-accent aria-[current]:bg-brand-subtle aria-[current]:text-brand-text';
            const props = {
              className: classes,
              'aria-current': current
                ? ((href.startsWith('#') ? 'location' : 'page') as
                    'location' | 'page')
                : undefined,
              'aria-label': label,
            };
            const content = (
              <>
                <Icon size={20} className="shrink-0" aria-hidden="true" />
                <span className="shell-label">{label}</span>
              </>
            );
            return (
              <li key={href}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    {href.startsWith('#') ? (
                      <a href={href} {...props}>
                        {content}
                      </a>
                    ) : (
                      <Link
                        href={href.slice(locale.length + 1) || '/'}
                        {...props}
                        onNavigate={closeForNavigation}
                      >
                        {content}
                      </Link>
                    )}
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    className="shell-compact-tooltip"
                  >
                    {label}
                  </TooltipContent>
                </Tooltip>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }
  function settings() {
    return (
      <div className="shell-settings flex items-center justify-between gap-1 border-t border-sidebar-border p-2">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button
              variant="ghost"
              className="shell-language"
              aria-label={t('language')}
              title={t('language')}
            >
              <Globe size={20} aria-hidden="true" />
              <span className="shell-label">
                {locale === 'ru' ? 'Русский' : 'English'}
              </span>
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              side="top"
              align="start"
              sideOffset={6}
              className="z-[70] min-w-32 rounded-xl border bg-popover p-1 text-popover-foreground shadow-md"
            >
              <Suspense>
                {locales.map((lang) => (
                  <LocaleLink
                    key={lang}
                    path={path}
                    lang={lang}
                    locale={locale}
                  />
                ))}
              </Suspense>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        {theme}
      </div>
    );
  }
  const brand = (
    <Link href="/" className="ui-l rounded-sm font-semibold">
      DinoWiki
    </Link>
  );
  return (
    <TooltipProvider delayDuration={450}>
      <div className="app-shell" onClick={followPreviewAnchor}>
        <a className="shell-skip" href="#main-content">
          {t('skip')}
        </a>
        <aside
          ref={desktop}
          className="shell-desktop fixed inset-y-0 left-0 z-30 flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
        >
          <div className="shell-top flex min-h-15 items-center justify-between gap-2 px-2">
            <div className="shell-brand px-3">{brand}</div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-disabled={!canExpand}
                  aria-label={canExpand ? t('sidebarToggle') : t('needsWidth')}
                  onClick={toggle}
                >
                  <PanelLeftClose
                    className="shell-collapse"
                    aria-hidden="true"
                  />
                  <PanelLeftOpen className="shell-expand" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <span className="shell-toggle-hint">{t('sidebarToggle')}</span>
                <span className="shell-width-hint">{t('needsWidth')}</span>
              </TooltipContent>
            </Tooltip>
          </div>
          {nav()}
          {settings()}
        </aside>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <header className="shell-mobile sticky top-0 z-30 flex h-(--shell-header) items-center gap-3 border-b bg-background px-2 pt-[env(safe-area-inset-top)]">
            <Dialog.Trigger asChild>
              <Button size="icon" variant="ghost" aria-label={t('menu')}>
                <Menu aria-hidden="true" />
              </Button>
            </Dialog.Trigger>
            {brand}
          </header>
          <Dialog.Portal>
            <Dialog.Overlay className="shell-backdrop fixed inset-0 z-40 bg-black/45" />
            <Dialog.Content
              className="shell-drawer fixed inset-y-0 left-0 z-50 flex w-[min(16rem,calc(100vw-2rem))] flex-col bg-sidebar text-sidebar-foreground"
              aria-describedby={undefined}
              onCloseAutoFocus={(event) => {
                if (
                  focusContent.current ||
                  matchMedia('(min-width: 768px)').matches
                ) {
                  event.preventDefault();
                  const toContent = focusContent.current;
                  focusContent.current = false;
                  if (toContent) main.current?.focus({ preventScroll: true });
                  else
                    desktop.current
                      ?.querySelector('button')
                      ?.focus({ preventScroll: true });
                }
              }}
            >
              <div className="flex min-h-15 items-center justify-between gap-2 px-4 pt-[env(safe-area-inset-top)]">
                <Dialog.Title className="sr-only">
                  {t('navigation')}
                </Dialog.Title>
                <Link
                  href="/"
                  onNavigate={closeForNavigation}
                  className="ui-l rounded-sm font-semibold"
                >
                  DinoWiki
                </Link>
                <Dialog.Close asChild>
                  <Button size="icon" variant="ghost" aria-label={t('close')}>
                    <X aria-hidden="true" />
                  </Button>
                </Dialog.Close>
              </div>
              {nav()}
              {settings()}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <div className="shell-content min-w-0">
          <div ref={body}>
            <main id="main-content" ref={main} tabIndex={-1}>
              {children}
            </main>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
