import { Separator } from '@/components/ui/separator';
import { LoadingDemo } from './loading-demo';
import {
  CircleCheck,
  TriangleAlert,
  CircleX,
  Info,
  Feather,
} from 'lucide-react';
import { Controls } from './controls';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { AppShell } from '../../app-shell';

export default async function DesignSystem({
  params,
}: PageProps<'/[locale]/dev/design-system'>) {
  if (process.env.NODE_ENV !== 'development') notFound();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Design' });
  return (
    <AppShell locale={locale} preview>
      <div className="content mx-auto px-5 pb-24 sm:px-10">
        <div className="@container">
          <h1 className="display-m mt-12 mb-8">{t('title')}</h1>
          <nav className="ui-m flex flex-wrap gap-x-6 gap-y-2">
            {(
              ['palette', 'type', 'geometry', 'controls', 'feedback'] as const
            ).map((key) => (
              <a
                key={key}
                href={'#' + key}
                className="text-link inline-flex min-h-11 items-center"
              >
                {t(key)}
              </a>
            ))}
          </nav>
          <section id="palette">
            <h2 className="heading-m mt-12 mb-6">{t('palette')}</h2>
            <div className="grid grid-cols-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
              {(
                [
                  ['background', 'bg-background border'],
                  ['surface', 'bg-card'],
                  ['text', 'bg-foreground'],
                  ['muted', 'bg-muted-foreground'],
                  ['action', 'bg-primary'],
                  ['tint', 'bg-brand-subtle'],
                ] as const
              ).map(([key, color]) => (
                <div key={key}>
                  <div className={'h-20 ' + color} />
                  <p className="caption mt-2 pr-2">{t(key)}</p>
                </div>
              ))}
            </div>
          </section>
          <section id="type">
            <h2 className="heading-m mt-16 mb-6">{t('type')}</h2>
            <p className="display-l">DinoWiki</p>
            <p className="display-s mt-4">
              <i>Micropachycephalosaurus</i>
            </p>
            <p className="body-m reading mt-6">
              {t.rich('prose', { i: (chunks) => <i>{chunks}</i> })}
            </p>
            <p className="caption mt-6 text-muted-foreground">{t('sample')}</p>
            <p className="body-s tabular-nums">
              {t('range')} · 0 · {t('unknown')} · × ± ≈ − ²
            </p>
            <details className="mt-6">
              <summary className="ui-m cursor-pointer py-3 text-brand-text">
                {t('scale')}
              </summary>
              {[
                'display-l',
                'display-m',
                'display-s',
                'heading-l',
                'heading-m',
                'heading-s',
                'body-l',
                'body-m',
                'body-s',
                'ui-l',
                'ui-m',
                'ui-s',
                'caption',
                'micro',
              ].map((role) => (
                <div
                  key={role}
                  className="flex flex-wrap items-baseline gap-x-6 border-t py-3"
                >
                  <code className="caption w-24 text-muted-foreground">
                    {role}
                  </code>
                  <p className={role}>{t('type')}</p>
                </div>
              ))}
              <p className="body-m">
                <em>{t('emphasis')}</em>
              </p>
            </details>
          </section>
          <section id="geometry">
            <h2 className="heading-m mt-16 mb-6">{t('geometry')}</h2>
            <div className="flex flex-wrap gap-5">
              {[0, 4, 6, 8, 12, 16].map((r, index) => (
                <div
                  key={r}
                  className={
                    'ui-m grid size-14 place-items-center border border-input ' +
                    [
                      'rounded-none',
                      'rounded-sm',
                      'rounded-md',
                      'rounded-lg',
                      'rounded-xl',
                      'rounded-2xl',
                    ][index]
                  }
                >
                  {r}
                </div>
              ))}
            </div>
            <div className="my-6 flex flex-wrap items-end gap-5">
              {[4, 8, 12, 16, 24, 32, 40, 64].map((space) => (
                <div className="caption" key={space}>
                  <div
                    className="mb-2 h-2 bg-foreground"
                    style={{ width: space / 16 + 'rem' }}
                  />
                  {space}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-5">
              {[16, 18, 20, 24].map((size) => (
                <Feather key={size} size={size} aria-hidden="true" />
              ))}
            </div>
          </section>
          <Separator decorative={false} className="mt-16" />
          <section id="controls">
            <h2 className="heading-m mt-10 mb-6">{t('controls')}</h2>
            <Controls />
          </section>
          <Separator className="mt-12" />
          <section id="feedback">
            <h2 className="heading-m mt-16 mb-6">{t('feedback')}</h2>
            <ul className="ui-m grid gap-4 sm:grid-cols-2">
              {(
                [
                  ['success', CircleCheck, 'text-success'],
                  ['warning', TriangleAlert, 'text-warning'],
                  ['error', CircleX, 'text-destructive'],
                  ['info', Info, 'text-info'],
                ] as const
              ).map(([key, Icon, color]) => (
                <li className="flex items-center gap-2" key={key}>
                  <Icon aria-hidden="true" size={18} className={color} />
                  {t(key)}
                </li>
              ))}
            </ul>
            <h3 className="heading-s mt-10 mb-4">{t('motion')}</h3>
            <LoadingDemo />
          </section>
        </div>
      </div>
    </AppShell>
  );
}
