import { useTranslations } from 'next-intl';

import { announceNavigation, Link } from '@/i18n/navigation';
import { repositoryUrl } from '@/shared/lib/repository';

interface SiteFooterProps {
  year: number;
  current: boolean;
}

const linkStyle =
  'inline-flex min-h-11 items-center gap-1 underline-offset-3 hover:text-brand-text hover:underline aria-[current]:text-foreground max-[651px]:min-h-9';

export function SiteFooter({ current, year }: SiteFooterProps) {
  const t = useTranslations();
  return (
    <footer className="border-t pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex w-[min(1200px,100%-2*clamp(16px,4.2vw,56px))] flex-wrap items-center justify-between gap-x-5 py-1.5 max-[651px]:pt-2 max-[651px]:pb-1">
        <span className="flex min-h-5.5 items-center text-xs text-muted-foreground max-[651px]:w-full">
          © {year} DinoWiki
        </span>
        <nav
          aria-label={t('Shell.footer')}
          className="flex flex-wrap items-center gap-x-[clamp(15px,2.4vw,32px)] text-[13px] leading-[1.4] font-[450] text-muted-foreground max-[651px]:gap-x-5"
        >
          <a href={repositoryUrl} className={linkStyle} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <Link
            className={linkStyle}
            href="/credits"
            aria-current={current ? 'page' : undefined}
            onNavigate={(event) => {
              if (current) event.preventDefault();
              else announceNavigation();
            }}
          >
            {t('Credits.title')}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
