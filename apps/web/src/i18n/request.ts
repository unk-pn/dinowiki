import { notFound } from 'next/navigation';
import { locale as rootLocale } from 'next/root-params';
import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';

import type EnglishDesignMessages from './messages/design-en.json';
import type EnglishMessages from './messages/en.json';
import { routing } from './routing';

type Locale = (typeof routing.locales)[number];
type MessageLoader<Messages> = () => Promise<{ default: Messages }>;

const messages = {
  en: () => import('./messages/en.json'),
  ru: () => import('./messages/ru.json'),
} satisfies Record<Locale, MessageLoader<typeof EnglishMessages>>;

const designMessages = {
  en: () => import('./messages/design-en.json'),
  ru: () => import('./messages/design-ru.json'),
} satisfies Record<Locale, MessageLoader<typeof EnglishDesignMessages>>;

export default getRequestConfig(async ({ locale: override }) => {
  const locale = override ?? (await rootLocale());
  if (!hasLocale(routing.locales, locale)) notFound();

  return {
    locale,
    messages: {
      ...(await messages[locale]()).default,
      ...(process.env.NODE_ENV === 'development'
        ? { Design: (await designMessages[locale]()).default }
        : {}),
    },
  };
});
