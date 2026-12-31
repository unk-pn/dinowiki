import { useQueries, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef } from 'react';

import type { Branch, BranchNode, PaleoLanguage } from '@dinowiki/contracts';

import { Link } from '@/i18n/navigation';
import { GenusLink } from '@/shared/components/paleo/genus-link';
import { Disclosure } from '@/shared/components/ui/disclosure';
import { RetryButton } from '@/shared/components/ui/retry-button';
import { TextLink } from '@/shared/components/ui/text-link';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import type { RecordData } from './model';
import { usePanelMotion } from './motion';
import { Jump, navigate, useSection } from './navigation';
import { labels } from './science';
import { styles } from './styles';

interface EdgesProps {
  nodes: BranchNode[];
  path: string[];
}
function Edges({ nodes, path }: EdgesProps) {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const svg = ref.current;
    const group = svg?.parentElement;
    if (!svg || !group) return;
    const rows = Array.from(group.querySelectorAll(':scope > ul > li'));
    const lines = svg.querySelectorAll('path');
    function draw() {
      if (!svg) return;
      const area = svg.getBoundingClientRect();
      const pin = group?.parentElement?.querySelector('[data-pin]')?.getBoundingClientRect();
      if (!pin) return;
      const x = pin.left + pin.width / 2 - area.left;
      const y = pin.top + pin.height / 2 - area.top;
      rows.forEach((row, index) => {
        const end = row.querySelector('[data-pin]')?.getBoundingClientRect();
        if (!end) return;
        const right = end.left + end.width / 2 - area.left;
        const bottom = end.top + end.height / 2 - area.top;
        const bend = Math.min(36, (right - x) / 2, (bottom - y) / 2);
        lines[index]?.setAttribute(
          'd',
          `M${x} ${y} V${bottom - bend} Q${x} ${bottom} ${x + bend} ${bottom} H${right}`
        );
      });
    }
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(group);
    for (const row of rows) observer.observe(row);
    return () => observer.disconnect();
  }, [nodes]);
  return (
    <svg ref={ref} aria-hidden="true" className={styles.edges}>
      {nodes.map((node) => (
        <path
          key={node.key}
          stroke={path.includes(node.key) ? 'var(--primary)' : 'var(--muted-foreground)'}
          strokeWidth={path.includes(node.key) ? 2.65 : 1.4}
          fill="none"
        />
      ))}
    </svg>
  );
}
interface TreeProps {
  branches: Branch[];
  locale: PaleoLanguage;
  path: string[];
  genus: string;
}
interface LimbProps extends TreeProps {
  node: BranchNode;
}
function Limb({ node, ...tree }: LimbProps) {
  const t = useTranslations('Genus');
  const catalog = useTranslations('Catalog');
  const { params } = useSection();
  const branch = tree.branches.find((b) => b.root.key === node.key);
  const param = 'open-' + node.key;
  const initialPages = branch?.items.length === 8 ? 1 : 0;
  const requested = Number(params.get(param));
  const limit = Math.ceil((branch?.total ?? 0) / 8);
  const count = Number.isSafeInteger(requested) ? Math.min(limit, Math.max(0, requested)) : 0;
  const pages = useQueries({
    queries: Array.from({ length: count }, (_, i) =>
      paleoQueries.children(node.key, tree.locale, (i + initialPages) * 8)
    ),
  });
  const items = new Map(branch?.items.map((child) => [child.key, child]));
  for (const page of pages) for (const child of page.data?.items ?? []) items.set(child.key, child);
  const ordered = Array.from(items.values()).sort(
    (one, two) => Number(tree.path.includes(two.key)) - Number(tree.path.includes(one.key))
  );
  const remaining = (branch?.total ?? 0) - items.size;
  const current = node.key === tree.genus;
  const failed = pages.find((page) => page.isError);
  const pending = pages.some((page) => page.isPending);
  const list = useRef<HTMLUListElement>(null);
  usePanelMotion(list, String(items.size));
  return (
    <li data-path={tree.path.includes(node.key)} data-kind={node.kind}>
      <div>
        <span data-pin="" aria-hidden="true" />
        {node.kind === 'clade' ? (
          <div>
            {node.rank && node.rank !== 'unranked' && <small>{node.rank}</small>}
            <button onClick={() => navigate('taxonomy', { clade: node.key })}>
              {node.displayName}
            </button>
            {node.dispute && <sup title={node.dispute}>*</sup>}
          </div>
        ) : current ? (
          <i lang="la" aria-current="true">
            {node.key}
          </i>
        ) : (
          <GenusLink genus={node.key} tab="taxonomy">
            <i lang="la">{node.key}</i>
          </GenusLink>
        )}
        {branch && branch.total > branch.items.length && (
          <button
            aria-expanded={count > 0}
            aria-label={remaining ? t('expand', { name: node.key }) + ' +' + remaining : t('less')}
            onClick={() =>
              navigate(
                'taxonomy',
                { [param]: remaining && count < limit ? String(count + 1) : '' },
                true
              )
            }
          >
            {remaining ? '+' + remaining : t('less')}
          </button>
        )}
        {count > 0 && remaining > 0 && (
          <button onClick={() => navigate('taxonomy', { [param]: '' }, true)}>{t('less')}</button>
        )}
        {pending && <small role="status">{catalog('loading')}</small>}
        {failed && (
          <RetryButton onRetry={() => void failed.refetch()}>{catalog('retry')}</RetryButton>
        )}
      </div>
      {items.size > 0 && (
        <div className={styles.children}>
          <Edges nodes={ordered} path={tree.path} />
          <ul ref={list}>
            {ordered.map((child) => (
              <Limb key={child.key} node={child} {...tree} />
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}
function visibleDepth(branches: Branch[], key: string): number {
  const branch = branches.find((item) => item.root.key === key);
  if (!branch) return 0;
  return (
    1 +
    Math.max(
      0,
      ...branch.items
        .filter((item) => item.kind === 'clade')
        .map((item) => visibleDepth(branches, item.key))
    )
  );
}
interface KinshipProps extends RecordData {
  preview?: boolean;
}
export function Kinship({ data, context, locale, vocabulary, preview }: KinshipProps) {
  const t = useTranslations('Genus');
  const catalog = useTranslations('Catalog');
  const { params } = useSection();
  const focus = preview ? '' : (params.get('clade') ?? '');
  const query = useQuery({ ...paleoQueries.children(focus, locale), enabled: !!focus });
  const { classification } = data;
  const route = classification.path.slice(
    Math.max(
      0,
      classification.path.findIndex((item) => item.key === 'Dinosauria')
    )
  );
  const branches = focus
    ? query.data
      ? [{ ...query.data, items: query.data.items.slice(0, 8) }]
      : []
    : (context?.branches ?? []);
  const root = branches[0];
  const heading = useRef<HTMLHeadingElement>(null);
  const previousFocus = useRef(focus);
  useLayoutEffect(() => {
    if (previousFocus.current !== focus && document.activeElement === document.body)
      heading.current?.focus({ preventScroll: true });
    previousFocus.current = focus;
  }, [focus]);
  const parent = branches.find((b) => b.root.key === classification.parent.key);
  const path = [...route.map((item) => item.key), data.genus];
  const depthStyle: React.CSSProperties & { '--depth': number } = {
    '--depth': Math.max(2, root ? visibleDepth(branches, root.root.key) : 0) + 0.45,
  };
  if (preview)
    return (
      <section className={styles.sampleGroup}>
        <h2>{t('related')}</h2>
        {parent ? (
          <>
            <small>
              {t('members', { visible: parent.items.length, total: parent.total })}{' '}
              <strong>{parent.root.displayName}</strong>
            </small>
            <div className={styles.sample}>
              {parent.items
                .toSorted((a, b) => Number(b.key === data.genus) - Number(a.key === data.genus))
                .map((item) => (
                  <p key={item.key}>
                    {item.kind === 'genus' && item.key !== data.genus ? (
                      <GenusLink genus={item.key} tab="taxonomy">
                        {item.key}
                      </GenusLink>
                    ) : (
                      item.key
                    )}
                  </p>
                ))}
            </div>
            <Jump tab="taxonomy">{t('treeLink')}</Jump>
          </>
        ) : (
          classification.parent.displayName
        )}
      </section>
    );
  return (
    <section>
      <div className={styles.treeHeading}>
        <h2 className={styles.treeTitle} tabIndex={-1} ref={heading}>
          {t('treeTitle')}
        </h2>
        <TextLink asChild>
          <Link
            className={styles.treeLink}
            href={'/evolution?genus=' + encodeURIComponent(data.genus)}
          >
            {t('openTree')}
          </Link>
        </TextLink>
      </div>
      <div className={styles.path}>
        {route.map((item) => (
          <button
            aria-current={root?.root.key === item.key ? 'location' : undefined}
            key={item.key}
            onClick={() => navigate('taxonomy', { clade: item.key })}
          >
            {item.displayName} ›
          </button>
        ))}
        <strong>{data.genus}</strong>
      </div>
      {(classification.placement || classification.disputeSummary) && (
        <small className={styles.notice}>
          {classification.placement
            ? labels([classification.placement], vocabulary, 'placement')
            : t('disputed')}
        </small>
      )}
      <div className={styles.path}>
        {root?.parent && root.root.key !== 'Dinosauria' && (
          <button onClick={() => navigate('taxonomy', { clade: root.parent?.key ?? '' })}>
            <span className="sr-only">{t('higher')} </span>↖ {root.parent.displayName}
          </button>
        )}
        {focus && <button onClick={() => navigate('taxonomy', { clade: '' })}>{t('reset')}</button>}
      </div>
      {root ? (
        <div className={styles.plot}>
          <ul className={styles.tree} style={depthStyle}>
            <Limb
              key={root.root.key}
              node={root.root}
              branches={branches}
              path={path}
              genus={data.genus}
              locale={locale}
            />
          </ul>
        </div>
      ) : focus && query.isPending ? (
        <p role="status">{catalog('loading')}</p>
      ) : query.isError ? (
        <RetryButton onRetry={() => void query.refetch()}>{catalog('retry')}</RetryButton>
      ) : (
        <p>{t('missing')}</p>
      )}
      <small className={styles.treeNote}>{t('treeNote')}</small>
      {classification.disputeSummary && (
        <p className={styles.explanation}>{classification.disputeSummary}</p>
      )}
      <div className={styles.provenance}>
        <Disclosure title={t('classification')}>
          {branches.map(
            (b) =>
              b.root.dispute && (
                <p key={b.root.key}>
                  {b.root.key} · {b.root.dispute}
                </p>
              )
          )}
          <p>Open Paleo · {path.join(' → ')}</p>
        </Disclosure>
      </div>
    </section>
  );
}
