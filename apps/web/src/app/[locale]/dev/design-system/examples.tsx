'use client';
import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';

import { GenusImage } from '@/shared/components/paleo/genus-image';
import { GenusLink } from '@/shared/components/paleo/genus-link';
import { ImageCredits } from '@/shared/components/paleo/image-credits';
import { PeriodLink } from '@/shared/components/paleo/period-link';
import { TaxonName } from '@/shared/components/paleo/taxon-name';
import { SiteFooter } from '@/shared/components/site-footer';
import { Disclosure } from '@/shared/components/ui/disclosure';
import { IconButton } from '@/shared/components/ui/icon-button';
import { PageLoading } from '@/shared/components/ui/page-loading';
import { Pagination } from '@/shared/components/ui/pagination';
import { RetryButton } from '@/shared/components/ui/retry-button';
import { SearchField } from '@/shared/components/ui/search-field';
import { TextLink } from '@/shared/components/ui/text-link';
import { getGenusImagery } from '@/shared/lib/genus-imagery';

import { BrandMark } from '../../shell/brand-mark';
import { CodeBlock } from './code-block';

interface ExampleProps {
  name: string;
  description: string;
  code: string;
  children: ReactNode;
}
function Example({ name, description, code, children }: ExampleProps) {
  return (
    <article className="grid min-w-0 gap-x-8 gap-y-3 border-t py-6 md:grid-cols-[1fr_1.5fr]">
      <div>
        <h3 className="heading-s">{name}</h3>
        <p className="body-s mt-2 text-muted-foreground">{description}</p>
      </div>
      <div className="min-w-0">
        <div className="mb-2">{children}</div>
        <CodeBlock name={name} code={code} />
      </div>
    </article>
  );
}

const genus = 'Tyrannosaurus';
const work = getGenusImagery(genus);

interface ExamplesProps {
  year: number;
}

export function Examples({ year }: ExamplesProps) {
  const t = useTranslations('Design');
  const catalog = useTranslations('Catalog');
  const shell = useTranslations('Shell');
  const [term, setTerm] = useState(genus);
  const [page, setPage] = useState(1);
  const [attempts, setAttempts] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  function reset() {
    setTerm(genus);
    input.current?.focus();
  }
  function retry() {
    setAttempts((n) => n + 1);
  }
  return (
    <section id="examples">
      <h2 className="heading-m mt-16 mb-6">{t('examples')}</h2>
      <Example
        name="SiteFooter"
        description={t('footer')}
        code={'<SiteFooter year={year} brandMark={<BrandMark />} current={false} />'}
      >
        <SiteFooter year={year} brandMark={<BrandMark />} current={false} />
      </Example>
      <Example
        name="TextLink"
        description={t('textLink')}
        code={`<TextLink href="/catalog">{shell('catalog')}</TextLink>
<TextLink href="#type">{t('type')}</TextLink>
<TextLink href="https://open-paleo.org/">Open Paleo</TextLink>`}
      >
        <div className="flex flex-wrap gap-x-4">
          <TextLink href="/catalog">{shell('catalog')}</TextLink>
          <TextLink href="#type">{t('type')}</TextLink>
          <TextLink href="https://open-paleo.org/">Open Paleo</TextLink>
        </div>
      </Example>
      <Example
        name="GenusLink"
        description={t('genusLink')}
        code={`<GenusLink genus="Tyrannosaurus">
  <i lang="la">Tyrannosaurus</i>
</GenusLink>`}
      >
        <GenusLink genus={genus}>
          <i lang="la">{genus}</i>
        </GenusLink>
      </Example>
      <Example
        name="PeriodLink"
        description={t('periodLink')}
        code={`<PeriodLink interval="Cretaceous">
  {t('cretaceous')}
</PeriodLink>`}
      >
        <PeriodLink interval="Cretaceous">{t('cretaceous')}</PeriodLink>
      </Example>
      <Example
        name="SearchField"
        description={t('searchField')}
        code={`<SearchField
  ref={input}
  aria-label={catalog('search')}
  placeholder={catalog('searchPlaceholder')}
  value={term}
  onChange={event => setTerm(event.currentTarget.value)}
  clearLabel={catalog('clear')}
  onClear={() => setTerm('')}
/>`}
      >
        <SearchField
          ref={input}
          aria-label={catalog('search')}
          placeholder={catalog('searchPlaceholder')}
          value={term}
          onChange={(event) => setTerm(event.currentTarget.value)}
          clearLabel={catalog('clear')}
          onClear={() => setTerm('')}
        />
      </Example>
      <Example
        name="IconButton"
        description={t('iconButton')}
        code={`<IconButton label={t('restore')} onClick={reset}>
  <RotateCcw aria-hidden="true" />
</IconButton>`}
      >
        <IconButton label={t('restore')} onClick={reset}>
          <RotateCcw aria-hidden="true" />
        </IconButton>
      </Example>
      <Example
        name="RetryButton"
        description={t('retryButton')}
        code={`<RetryButton onRetry={retry}>
  {catalog('retry')}
</RetryButton>`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <RetryButton onRetry={retry}>{catalog('retry')}</RetryButton>
          <span role="status" className="caption">
            {t('attempts', { attempts })}
          </span>
        </div>
      </Example>
      <Example
        name="Disclosure"
        description={t('disclosure')}
        code={`<Disclosure title={t('sample')}>
  <p>{t('range')}</p>
</Disclosure>`}
      >
        <Disclosure title={t('sample')}>
          <p>{t('range')}</p>
        </Disclosure>
      </Example>
      <Example
        name="PageLoading"
        description={t('pageLoading')}
        code={`<PageLoading label={catalog('loading')} />`}
      >
        <Disclosure title={t('previewLoading')}>
          <PageLoading label={catalog('loading')} />
        </Disclosure>
      </Example>
      <Example
        name="Pagination"
        description={t('pages')}
        code={`<Pagination
  page={page}
  totalPages={3}
  navigation={{ onPageChange: setPage }}
/>`}
      >
        <Pagination page={page} totalPages={3} navigation={{ onPageChange: setPage }} />
      </Example>
      {work && (
        <Example
          name="ImageCredits"
          description={t('credits')}
          code={`<ImageCredits work={work} variant="card" />
<ImageCredits work={work} variant="detail" />`}
        >
          <figure className="max-w-sm">
            <GenusImage work={work} />
            <figcaption className="mt-3 grid gap-2">
              <TaxonName genus={genus} displayName={genus} />
              <ImageCredits work={work} variant="card" />
              <ImageCredits work={work} variant="detail" />
            </figcaption>
          </figure>
        </Example>
      )}
    </section>
  );
}
