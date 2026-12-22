import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getTranslations } from 'next-intl/server';
import { ThemeToggle } from './theme-toggle';
const languageNames = { en: 'English', ru: 'Русский' };
export async function Preferences({
  locale,
  href,
}: {
  locale: string;
  href: string;
}) {
  const t = await getTranslations({ locale, namespace: 'Preview' });
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav
        aria-label={t('language')}
        className="flex min-w-0 flex-wrap items-center gap-3 ui-m"
      >
        {/* A locale change replaces the document, including its language and theme bootstrap. */}
        {routing.locales.map((language) => (
          <a
            key={language}
            href={getPathname({ href, locale: language })}
            lang={language}
            hrefLang={language}
            aria-current={language === locale ? 'page' : undefined}
            className="inline-flex min-h-11 items-center rounded-sm px-1 hover:text-brand-text aria-[current=page]:underline aria-[current=page]:text-brand-text"
          >
            {languageNames[language]}
          </a>
        ))}
      </nav>
      <ThemeToggle />
    </div>
  );
}
