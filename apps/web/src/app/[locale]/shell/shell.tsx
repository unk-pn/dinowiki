'use client';

import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Dialog } from 'radix-ui';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { announceNavigation, Link } from '@/i18n/navigation';
import { Button } from '@/shared/components/ui/button';
import { TooltipProvider } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/lib/utils';

import styles from './shell.module.css';
import { type Entry, Navigation } from './shell-navigation';
import { Settings } from './shell-settings';
import { usePreviewAnchors } from './use-preview-anchors';
import { useShellHeaderHeight } from './use-shell-header-height';

const desktopQuery = '(min-width: 1024px)';

interface ShellProps {
  locale: string;
  locales: readonly string[];
  entries: readonly Entry[];
  theme: ReactNode;
  brandMark: ReactNode;
  preview: boolean;
  children: ReactNode;
}

export function Shell({
  locale,
  locales,
  entries,
  theme,
  brandMark,
  preview,
  children,
}: ShellProps) {
  const t = useTranslations('Shell');
  const path = usePathname();
  const main = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  const desktop = useRef<HTMLDivElement>(null);
  const mobile = useRef<HTMLDivElement>(null);
  const desktopBrand = useRef<HTMLAnchorElement>(null);
  const mobileMenu = useRef<HTMLButtonElement>(null);
  const lastFocused = useRef<Element | null>(null);
  const lastDrawer = useRef<HTMLDivElement | null>(null);
  const closeTarget = useRef<'content' | null>(null);
  const [open, setOpen] = useState(false);
  const [desktopLanguageOpen, setDesktopLanguageOpen] = useState(false);

  useShellHeaderHeight(header);
  const { hash, followPreviewAnchor } = usePreviewAnchors({ preview, main, closeForNavigation });

  useEffect(() => {
    function rememberFocus(target: EventTarget | null) {
      if (
        target instanceof Element &&
        target !== document.body &&
        target !== document.documentElement
      ) {
        lastFocused.current = target;
      }
    }
    function handleFocusIn(event: FocusEvent) {
      rememberFocus(event.target);
    }
    rememberFocus(document.activeElement);
    document.addEventListener('focusin', handleFocusIn);
    return () => document.removeEventListener('focusin', handleFocusIn);
  }, []);

  useEffect(() => {
    const media = matchMedia(desktopQuery);
    function resize() {
      if (!media.matches) setDesktopLanguageOpen(false);
      if (media.matches && open) {
        setOpen(false);
        return;
      }

      const focused = document.activeElement;
      const focusLost = focused === document.body || focused === document.documentElement;
      const previous = focusLost ? lastFocused.current : focused;
      const hiddenHeader = media.matches ? mobile.current : desktop.current;
      const visibleHeader = media.matches ? desktop.current : mobile.current;
      // The window can return to the same header after briefly hiding its focused element.
      if (hiddenHeader?.contains(previous) || (focusLost && visibleHeader?.contains(previous))) {
        const destination = media.matches ? desktopBrand.current : mobileMenu.current;
        destination?.focus({ preventScroll: true });
      }
    }
    media.addEventListener('change', resize);
    return () => media.removeEventListener('change', resize);
  }, [open]);

  function handleDrawerOpenChange(nextOpen: boolean) {
    if (nextOpen) closeTarget.current = null;
    setOpen(nextOpen);
  }

  function handleDrawerClose(event: Event) {
    event.preventDefault();
    // A previous FocusScope can finish closing after a new Drawer has mounted.
    const drawer = lastDrawer.current;
    if (!drawer || event.target !== drawer || drawer.dataset.state === 'open') return;
    lastDrawer.current = null;

    const target = closeTarget.current;
    closeTarget.current = null;
    if (target === 'content') {
      main.current?.focus({ preventScroll: true });
      return;
    }
    if (main.current?.contains(document.activeElement)) return;

    const destination = matchMedia(desktopQuery).matches
      ? desktopBrand.current
      : mobileMenu.current;
    destination?.focus({ preventScroll: true });
  }

  function handleLanguageClose(event: Event) {
    if (!matchMedia(desktopQuery).matches) {
      event.preventDefault();
      mobileMenu.current?.focus({ preventScroll: true });
    }
  }

  function closeForNavigation() {
    if (!open) return;
    closeTarget.current = 'content';
    // Start closing before a preview anchor scrolls into view.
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
  const navigationProps = { entries, locale, path, hash, preview, onNavigate: handleNavigation };
  const settingsProps = {
    locale,
    locales,
    theme,
    path,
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
        <Dialog.Root open={open} onOpenChange={handleDrawerOpenChange}>
          <header ref={header} className="sticky top-0 z-30 border-b bg-background">
            <div ref={desktop} className={styles.topbar}>
              <Link
                ref={desktopBrand}
                onNavigate={announceNavigation}
                href="/"
                className="ui-l inline-flex min-h-11 min-w-0 items-center gap-2 justify-self-start rounded-sm font-semibold wrap-anywhere"
              >
                {brandMark}
                <span>DinoWiki</span>
              </Link>
              <Navigation placement="topbar" {...navigationProps} />
              <Settings
                placement="topbar"
                {...settingsProps}
                desktopLanguageOpen={desktopLanguageOpen}
                onLanguageChange={setDesktopLanguageOpen}
                onLanguageClose={handleLanguageClose}
              />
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
                className="ui-l inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold"
              >
                {brandMark}
                <span>DinoWiki</span>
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
              ref={(node) => {
                if (node) lastDrawer.current = node;
              }}
              onCloseAutoFocus={handleDrawerClose}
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
