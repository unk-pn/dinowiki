import type { PaleoLanguage } from '@dinowiki/contracts';
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'ru'] as const satisfies readonly PaleoLanguage[],
  defaultLocale: 'en',
  localePrefix: 'always',
});
