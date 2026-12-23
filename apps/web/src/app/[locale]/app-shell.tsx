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
  const home = getPathname({ locale, href: '/' });
  const entries: { href: string; label: string; icon: 'home' | 'catalog' }[] = [
    { href: home, label: t('home'), icon: 'home' },
  ];
  if (!preview)
    entries.push({
      href: getPathname({ locale, href: '/catalog' }),
      label: t('catalog'),
      icon: 'catalog',
    });
  const demo = preview
    ? [
        { href: '#palette', label: t('catalog'), icon: 'catalog' as const },
        { href: '#type', label: t('evolution'), icon: 'evolution' as const },
        { href: '#geometry', label: t('periods'), icon: 'periods' as const },
        { href: '#controls', label: t('map'), icon: 'map' as const },
        {
          href: '#feedback',
          label: t('comparison'),
          icon: 'comparison' as const,
        },
      ]
    : [];
  return (
    <Shell
      locale={locale}
      locales={routing.locales}
      entries={[...entries, ...demo]}
      theme={<ThemeToggle />}
      preview={preview}
    >
      {children}
    </Shell>
  );
}
