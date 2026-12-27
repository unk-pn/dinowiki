import { defineRouting } from 'next-intl/routing';

import type { PaleoLanguage } from '@dinowiki/contracts';

export const routing = defineRouting({
  locales: ['en', 'ru'] as const satisfies readonly PaleoLanguage[],
  defaultLocale: 'en',
  localePrefix: 'always',
});
