'use client';

import {
  BookOpen,
  CalendarDays,
  Columns2,
  GitFork,
  Globe,
  House,
  Map,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Dialog, DropdownMenu } from 'radix-ui';
import { type MouseEvent, type ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { announceNavigation, Link } from '@/i18n/navigation';
import { Button } from '@/shared/components/ui/button';
import { TooltipProvider } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/lib/utils';

import styles from './shell.module.css';

const icons = {
  home: House,
  catalog: BookOpen,
  evolution: GitFork,
  periods: CalendarDays,
  map: Map,
  comparison: Columns2,
};
const localePrefix = /^\/[^/]+/;
const desktopQuery = '(min-width: 1024px)';
interface Entry {
  href?: string;
  label: string;
  icon: keyof typeof icons;
}

interface LocaleLinkProps {
  path: string;
  lang: string;
  locale: string;
}

function LocaleLink({ path, lang, locale }: LocaleLinkProps) {
  const query = useSearchParams().toString();
  return (
    <DropdownMenu.Item asChild>
      <a
        href={path.replace(localePrefix, '/' + lang) + (query ? '?' + query : '')}
        hrefLang={lang}
        lang={lang}
        aria-current={lang === locale ? 'true' : undefined}
        className="ui-m flex min-h-11 items-center rounded-md px-3 aria-[current]:text-brand-text data-highlighted:bg-muted"
      >
        {lang === 'ru' ? 'Русский' : 'English'}
      </a>
    </DropdownMenu.Item>
  );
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

function NavigationItem({
  placement,
  entry: { href, label, icon },
  locale,
  path,
  hash,
  onNavigate,
}: NavigationItemProps) {
  const topbar = placement === 'topbar';
  const Icon = icons[icon];
  const anchor = href?.startsWith('#');
  const current = anchor
    ? (hash || '#palette') === href
    : href && (path === href || (icon === 'catalog' && path.startsWith(href + '/')));
  const layout = topbar
    ? 'ui-m flex min-h-11 items-center rounded-sm text-center'
    : 'ui-m flex min-h-11 items-center gap-3 rounded-lg px-3';
  let ariaCurrent: 'page' | 'location' | undefined;
  if (current) ariaCurrent = anchor ? 'location' : 'page';
  const props = {
    className:
      layout +
      (topbar
        ? ' hover:underline aria-[current]:font-semibold aria-[current]:text-brand-text aria-[current]:underline'
        : ' hover:bg-sidebar-accent aria-[current]:bg-brand-subtle aria-[current]:text-brand-text'),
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
        className={layout + ' cursor-not-allowed text-muted-foreground'}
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

function Navigation({ entries, preview, ...itemProps }: NavigationProps) {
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

interface SettingsProps {
  placement: Placement;
  locale: string;
  locales: readonly string[];
  theme: ReactNode;
  path: string;
  desktopLanguageOpen: boolean;
  onLanguageChange: (open: boolean) => void;
  onMobileFocus: () => void;
}

function Settings({
  placement,
  locale,
  locales,
  theme,
  path,
  desktopLanguageOpen,
  onLanguageChange,
  onMobileFocus,
}: SettingsProps) {
  const topbar = placement === 'topbar';
  const t = useTranslations('Shell');
  const language = locale === 'ru' ? 'Русский' : 'English';
  return (
    <div
      className={
        topbar
          ? 'flex min-w-0 flex-wrap items-center justify-end gap-1'
          : 'flex items-center justify-between gap-1 border-t border-sidebar-border p-2'
      }
    >
      <DropdownMenu.Root
        open={topbar ? desktopLanguageOpen : undefined}
        onOpenChange={topbar ? onLanguageChange : undefined}
      >
        <DropdownMenu.Trigger asChild>
          <Button
            variant="ghost"
            className={topbar ? 'max-w-full' : undefined}
            aria-label={language + ' — ' + t('language')}
            title={t('language')}
          >
            <Globe size={20} aria-hidden="true" />
            <span className={topbar ? 'min-w-0 truncate' : undefined}>{language}</span>
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side={topbar ? 'bottom' : 'top'}
            align={topbar ? 'end' : 'start'}
            sideOffset={6}
            onCloseAutoFocus={(event) => {
              if (topbar && !matchMedia(desktopQuery).matches) {
                event.preventDefault();
                onMobileFocus();
              }
            }}
            className="z-[70] min-w-32 rounded-xl border bg-popover p-1 text-popover-foreground shadow-md"
          >
            <Suspense>
              {locales.map((lang) => (
                <LocaleLink key={lang} path={path} lang={lang} locale={locale} />
              ))}
            </Suspense>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {theme}
    </div>
  );
}

interface ShellProps {
  locale: string;
  locales: readonly string[];
  entries: readonly Entry[];
  theme: ReactNode;
  preview: boolean;
  children: ReactNode;
}

export function Shell({ locale, locales, entries, theme, preview, children }: ShellProps) {
  const t = useTranslations('Shell');
  const path = usePathname();
  const main = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  const desktop = useRef<HTMLDivElement>(null);
  const mobile = useRef<HTMLDivElement>(null);
  const desktopBrand = useRef<HTMLAnchorElement>(null);
  const mobileMenu = useRef<HTMLButtonElement>(null);
  const closeTarget = useRef<'content' | 'desktop' | null>(null);
  const [open, setOpen] = useState(false);
  const [desktopLanguageOpen, setDesktopLanguageOpen] = useState(false);
  const [hash, setHash] = useState('');

  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--shell-header-height', element.offsetHeight + 'px');
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    return () => {
      observer.disconnect();
      root.style.removeProperty('--shell-header-height');
    };
  }, []);

  useEffect(() => {
    const media = matchMedia(desktopQuery);
    let lastFocused = document.activeElement;
    const rememberFocus = (event: FocusEvent) => {
      if (event.target instanceof Element) lastFocused = event.target;
    };
    const resize = () => {
      if (!media.matches) setDesktopLanguageOpen(false);
      if (media.matches && open) {
        closeTarget.current = 'desktop';
        setOpen(false);
        return;
      }
      const focused = document.activeElement;
      const previous = focused === document.body ? lastFocused : focused;
      if (media.matches && mobile.current?.contains(previous)) {
        desktopBrand.current?.focus({ preventScroll: true });
      } else if (!media.matches && desktop.current?.contains(previous)) {
        mobileMenu.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('focusin', rememberFocus);
    media.addEventListener('change', resize);
    return () => {
      document.removeEventListener('focusin', rememberFocus);
      media.removeEventListener('change', resize);
    };
  }, [open]);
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

  function closeForNavigation() {
    if (!open) return;
    closeTarget.current = 'content';
    flushSync(() => setOpen(false));
  }
  function handleNavigation(href: string) {
    if (href === location.pathname + location.search) closeForNavigation();
    else navigateFromShell();
  }
  function navigateFromShell() {
    announceNavigation();
    closeForNavigation();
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
  const navigationProps = { entries, locale, path, hash, preview, onNavigate: handleNavigation };
  const settingsProps = {
    locale,
    locales,
    theme,
    path,
    desktopLanguageOpen,
    onLanguageChange: setDesktopLanguageOpen,
    onMobileFocus: () => mobileMenu.current?.focus({ preventScroll: true }),
  };
  return (
    <TooltipProvider delayDuration={450}>
      <div className={cn('app-shell', styles.container)} onClick={followPreviewAnchor}>
        <a
          className="fixed top-2 left-2 z-80 translate-y-[-150%] rounded-lg bg-card px-4 py-2 text-brand-text focus:translate-y-0"
          href="#main-content"
        >
          {t('skip')}
        </a>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <header ref={header} className="sticky top-0 z-30 border-b bg-background">
            <div ref={desktop} className={styles.topbar}>
              <Link
                ref={desktopBrand}
                onNavigate={announceNavigation}
                href="/"
                className="ui-l inline-flex min-h-11 min-w-0 items-center gap-2 justify-self-start rounded-sm font-semibold wrap-anywhere"
              >
                <span>DinoWiki</span>
              </Link>
              <Navigation placement="topbar" {...navigationProps} />
              <Settings placement="topbar" {...settingsProps} />
            </div>
            <div
              ref={mobile}
              className={cn(
                styles.mobile,
                'flex items-center gap-3 px-2 pt-[env(safe-area-inset-top)]'
              )}
            >
              <Dialog.Trigger asChild>
                <Button ref={mobileMenu} size="icon" variant="ghost" aria-label={t('menu')}>
                  <Menu aria-hidden="true" />
                </Button>
              </Dialog.Trigger>
              <Link
                href="/"
                onNavigate={announceNavigation}
                className="ui-l rounded-sm font-semibold"
              >
                DinoWiki
              </Link>
            </div>
          </header>
          <Dialog.Portal>
            <Dialog.Overlay
              className={cn(styles.backdrop, 'veil fixed inset-0 z-40 bg-black/45')}
            />
            <Dialog.Content
              className={cn(
                styles.drawer,
                'fixed inset-y-0 left-0 z-50 flex w-[min(16rem,calc(100vw-2rem))] flex-col bg-sidebar text-sidebar-foreground'
              )}
              aria-describedby={undefined}
              onCloseAutoFocus={(event) => {
                const target = closeTarget.current;
                closeTarget.current = null;
                if (
                  target === 'content' ||
                  target === 'desktop' ||
                  matchMedia(desktopQuery).matches
                ) {
                  event.preventDefault();
                  let destination: HTMLElement | null = main.current;
                  if (target !== 'content')
                    destination = matchMedia(desktopQuery).matches
                      ? desktopBrand.current
                      : mobileMenu.current;
                  destination?.focus({ preventScroll: true });
                }
              }}
            >
              <div className="flex min-h-15 items-center justify-between gap-2 px-4 pt-[env(safe-area-inset-top)]">
                <Dialog.Title className="sr-only">{t('navigation')}</Dialog.Title>
                <Link
                  href="/"
                  onNavigate={navigateFromShell}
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
              <Navigation placement="drawer" {...navigationProps} />
              <Settings placement="drawer" {...settingsProps} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <main id="main-content" ref={main} tabIndex={-1} className="min-w-0">
          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}
