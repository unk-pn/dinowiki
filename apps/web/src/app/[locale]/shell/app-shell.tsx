import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

import { BrandMark } from './brand-mark';
import { getCopyrightYear } from './copyright-year';
import { Shell } from './shell';
import { ThemeToggle } from './theme-toggle';

interface AppShellProps {
  locale: string;
  children: ReactNode;
}

export async function AppShell({ locale, children }: AppShellProps) {
  const [t, year] = await Promise.all([
    getTranslations({ locale, namespace: 'Shell' }),
    getCopyrightYear(),
  ]);
  const entries = [
    {
      href: getPathname({ locale, href: '/' }),
      label: t('home'),
      icon: 'home',
    },
    {
      href: getPathname({ locale, href: '/catalog' }),
      label: t('catalog'),
      icon: 'catalog',
    },
    {
      href: getPathname({ locale, href: '/evolution' }),
      label: t('evolution'),
      icon: 'evolution',
    },
    {
      icon: 'periods',
      href: getPathname({ locale, href: '/periods' }),
      label: t('periods'),
    },
    { icon: 'map', label: t('map') },
    { icon: 'comparison', label: t('comparison') },
  ] as const;
  return (
    <Shell
      locale={locale}
      locales={routing.locales}
      entries={entries}
      theme={<ThemeToggle />}
      brandMark={<BrandMark />}
      year={year}
    >
      {children}
    </Shell>
  );
}
