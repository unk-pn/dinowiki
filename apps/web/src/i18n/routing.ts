import { defineRouting } from 'next-intl/routing';

import { defaultPaleoLanguage, paleoLanguages } from '@dinowiki/contracts';

export const routing = defineRouting({
  locales: paleoLanguages,
  defaultLocale: defaultPaleoLanguage,
  localePrefix: 'always',
});
