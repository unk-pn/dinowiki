import { routing } from '@/i18n/routing';
import type { Metadata, Viewport } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { notFound } from 'next/navigation';
import '../globals.css';
import { Providers } from '../providers';

import localFont from 'next/font/local';
const onestlatin = localFont({
  src: [
    {
      path: '../fonts/onest-latin-wght-normal.woff2',
      weight: '100 900',
      style: 'normal',
    },
  ],
  variable: '--onestlatin',
  adjustFontFallback: false,
  preload: true,
});
const onestcyrillic = localFont({
  src: [
    {
      path: '../fonts/onest-cyrillic-wght-normal.woff2',
      weight: '100 900',
      style: 'normal',
    },
  ],
  variable: '--onestcyrillic',
  adjustFontFallback: false,
  preload: false,
});
const literatalatin = localFont({
  src: [
    {
      path: '../fonts/literata-latin-wght-normal.woff2',
      weight: '200 900',
      style: 'normal',
    },
    {
      path: '../fonts/literata-latin-wght-italic.woff2',
      weight: '200 900',
      style: 'italic',
    },
  ],
  variable: '--literatalatin',
  adjustFontFallback: false,
  preload: false,
});
const literatacyrillic = localFont({
  src: [
    {
      path: '../fonts/literata-cyrillic-wght-normal.woff2',
      weight: '200 900',
      style: 'normal',
    },
    {
      path: '../fonts/literata-cyrillic-wght-italic.woff2',
      weight: '200 900',
      style: 'italic',
    },
  ],
  variable: '--literatacyrillic',
  adjustFontFallback: false,
  preload: false,
});
export const metadata: Metadata = { title: 'DinoWiki' };
export const viewport: Viewport = { viewportFit: 'cover' };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`antialiased ${onestlatin.variable} ${onestcyrillic.variable} ${literatalatin.variable} ${literatacyrillic.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('dinowiki-sidebar')==='compact')document.documentElement.dataset.sidebar='compact'}catch{}",
          }}
        />
      </head>
      <body>
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
