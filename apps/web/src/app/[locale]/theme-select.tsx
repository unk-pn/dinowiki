'use client';

import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

export function ThemeSelect() {
  const t = useTranslations('Theme');
  const { theme, setTheme } = useTheme();
  const hydrated = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  return (
    <label className="flex items-center gap-2 text-sm">
      {t('label')}
      <select
        className="h-9 rounded-lg border border-input bg-background px-2 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        disabled={!hydrated}
        value={hydrated ? (theme ?? 'system') : 'system'}
        onChange={(event) => setTheme(event.target.value)}
      >
        <option value="system">{t('system')}</option>
        <option value="light">{t('light')}</option>
        <option value="dark">{t('dark')}</option>
      </select>
    </label>
  );
}
