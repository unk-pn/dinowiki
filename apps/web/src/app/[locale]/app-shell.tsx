import { Shell } from '@/components/app-shell/shell';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { ThemeToggle } from './theme-toggle';

export async function AppShell({
  locale,
  preview = false,
  children,
}: {
  locale: string;
  preview?: boolean;
  children: ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: 'Shell' });
  const future = [
    { icon: 'evolution', anchor: '#type' },
    { icon: 'periods', anchor: '#geometry' },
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
    ...(process.env.NODE_ENV === 'development'
      ? future.map(({ icon, anchor }) => ({
          href: preview ? anchor : undefined,
          label: preview ? t(`preview.${icon}`) : t(icon),
          icon,
        }))
      : []),
  ] as const;
  return (
    <Shell
      locale={locale}
      locales={routing.locales}
      entries={entries}
      theme={<ThemeToggle />}
      preview={preview}
    >
      {children}
    </Shell>
  );
}
