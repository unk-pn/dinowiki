import { Globe } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import { type ReactNode, Suspense } from 'react';

import { Button } from '@/shared/components/ui/button';

const localePrefix = /^\/[^/]+/;

function languageName(locale: string) {
  return locale === 'ru' ? 'Русский' : 'English';
}

interface LocaleLinkProps {
  path: string;
  lang: string;
  locale: string;
}

function LocaleLink({ path, lang, locale }: LocaleLinkProps) {
  const query = useSearchParams().toString();
  const href = path.replace(localePrefix, '/' + lang) + (query ? '?' + query : '');
  return (
    <DropdownMenu.Item asChild>
      <a
        href={href}
        ref={(link) => {
          // The menu mounts on demand. Native history updates do not emit hashchange.
          if (
            link &&
            (path.endsWith('/dev/design-system') ||
              path.endsWith('/credits') ||
              (path.endsWith('/periods') && location.hash.startsWith('#layer=')))
          )
            link.href = href + location.hash;
        }}
        hrefLang={lang}
        lang={lang}
        aria-current={lang === locale ? 'true' : undefined}
        className="ui-m flex min-h-11 items-center rounded-md px-3 aria-[current]:text-brand-text data-highlighted:bg-muted"
      >
        {languageName(lang)}
      </a>
    </DropdownMenu.Item>
  );
}

interface CommonSettingsProps {
  locale: string;
  locales: readonly string[];
  theme: ReactNode;
  path: string;
}
type SettingsProps = CommonSettingsProps &
  (
    | { placement: 'drawer' }
    | {
        placement: 'topbar';
        desktopLanguageOpen: boolean;
        onLanguageChange: (open: boolean) => void;
        onLanguageClose?: (event: Event) => void;
      }
  );

export function Settings(props: SettingsProps) {
  const { locale, locales, theme, path } = props;
  const topbar = props.placement === 'topbar';
  const t = useTranslations('Shell');
  const language = languageName(locale);
  return (
    <div
      className={
        topbar
          ? 'flex min-w-0 flex-wrap items-center justify-end gap-1'
          : 'flex items-center justify-between gap-1 border-t border-sidebar-border p-2'
      }
    >
      <DropdownMenu.Root
        open={topbar ? props.desktopLanguageOpen : undefined}
        onOpenChange={topbar ? props.onLanguageChange : undefined}
      >
        <DropdownMenu.Trigger asChild>
          <Button
            variant="ghost"
            className={topbar ? 'max-w-full' : undefined}
            aria-label={language + ' – ' + t('language')}
            title={t('language')}
          >
            <Globe size={20} aria-hidden="true" />
            <span className={topbar ? 'min-w-0 truncate' : undefined}>{language}</span>
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side={topbar ? 'bottom' : 'top'}
            align={topbar ? 'end' : 'start'}
            sideOffset={6}
            onCloseAutoFocus={topbar ? props.onLanguageClose : undefined}
            className="z-70 min-w-32 rounded-xl border bg-popover p-1 text-popover-foreground shadow-md"
          >
            <Suspense>
              {locales.map((lang) => (
                <LocaleLink key={lang} path={path} lang={lang} locale={locale} />
              ))}
            </Suspense>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {theme}
    </div>
  );
}
