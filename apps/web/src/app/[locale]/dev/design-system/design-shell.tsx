'use client';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';

import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { TextLink } from '@/shared/components/ui/text-link';
import { TooltipProvider } from '@/shared/components/ui/tooltip';

import { BrandMark } from '../../shell/brand-mark';
import { Settings } from '../../shell/shell-settings';
import { ThemeToggle } from '../../shell/theme-toggle';
import { useShellHeaderHeight } from '../../shell/use-shell-header-height';
import { usePreviewAnchors } from './use-preview-anchors';

interface DesignShellProps {
  locale: string;
  children: ReactNode;
}
const sections = ['palette', 'type', 'geometry', 'controls', 'examples', 'feedback'] as const;
export function DesignShell({ locale, children }: DesignShellProps) {
  const t = useTranslations('Design');
  const shell = useTranslations('Shell');
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);
  useShellHeaderHeight(header);
  const { hash, followPreviewAnchor } = usePreviewAnchors(main);
  return (
    <TooltipProvider delayDuration={450}>
      <div className="app-shell" onClick={followPreviewAnchor}>
        <a
          href="#main-content"
          className="sr-only z-50 bg-background focus:not-sr-only focus:fixed"
        >
          {shell('skip')}
        </a>
        <header
          ref={header}
          className="sticky top-0 z-30 border-b bg-background pt-[env(safe-area-inset-top)]"
        >
          <div className="content mx-auto flex flex-wrap items-center justify-between gap-x-3 px-3 py-1 sm:px-10 lg:max-w-none lg:pr-[max(1rem,env(safe-area-inset-right))] lg:pl-[max(1rem,env(safe-area-inset-left))]">
            <Link href="/" className="ui-l inline-flex min-h-11 items-center gap-2 font-semibold">
              <BrandMark />
              DinoWiki
            </Link>
            <span className="ui-m order-last w-full pb-1 text-muted-foreground sm:order-none sm:me-auto sm:w-auto sm:pb-0">
              {t('title')}
            </span>
            <Settings
              placement="topbar"
              locale={locale}
              locales={routing.locales}
              path={path}
              theme={<ThemeToggle />}
              desktopLanguageOpen={open}
              onLanguageChange={setOpen}
            />
          </div>
        </header>
        <main
          ref={main}
          id="main-content"
          tabIndex={-1}
          className="content mx-auto px-5 pb-24 max-sm:scroll-mt-7 sm:px-10 max-sm:[&_section]:scroll-mt-7"
        >
          <h1 className="display-m mt-12 mb-8">{t('title')}</h1>
          <nav aria-label={t('title')} className="ui-m flex flex-wrap gap-x-6 gap-y-2">
            {sections.map((key) => (
              <TextLink
                key={key}
                href={'#' + key}
                aria-current={(hash || '#palette') === '#' + key ? 'location' : undefined}
                className="inline-flex min-h-11 items-center aria-[current]:font-semibold"
              >
                {t(key)}
              </TextLink>
            ))}
          </nav>
          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}
