import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

import { BrandMark } from './brand-mark';
import { Shell } from './shell';
import { ThemeToggle } from './theme-toggle';

interface AppShellProps {
  locale: string;
  preview?: boolean;
  children: ReactNode;
}

export async function AppShell({ locale, preview = false, children }: AppShellProps) {
  const t = await getTranslations({ locale, namespace: 'Shell' });
  const future = [
    { icon: 'map', anchor: '#controls' },
    { icon: 'comparison', anchor: '#feedback' },
  ] as const;
  const entries = [
    {
      href: getPathname({ locale, href: '/' }),
      label: t('home'),
      icon: 'home',
    },
    {
      href: preview ? '#palette' : getPathname({ locale, href: '/catalog' }),
      label: t('catalog'),
      icon: 'catalog',
    },
    {
      href: preview ? '#type' : getPathname({ locale, href: '/evolution' }),
      label: preview ? t('preview.evolution') : t('evolution'),
      icon: 'evolution',
    },
    {
      icon: 'periods',
      href: preview ? '#geometry' : getPathname({ locale, href: '/periods' }),
      label: preview ? t('preview.periods') : t('periods'),
    },
    ...future.map(({ icon, anchor }) => ({
      ...(preview && { href: anchor }),
      label: preview ? t(`preview.${icon}`) : t(icon),
      icon,
    })),
  ] as const;
  return (
    <Shell
      locale={locale}
      locales={routing.locales}
      entries={entries}
      theme={<ThemeToggle />}
      brandMark={<BrandMark />}
      preview={preview}
    >
      {children}
    </Shell>
  );
}
