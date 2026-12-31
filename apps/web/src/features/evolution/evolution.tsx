'use client';

import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';

import type { Branch, PaleoLanguage } from '@dinowiki/contracts';

import { RetryButton } from '@/shared/components/ui/retry-button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { paleoQueries } from '@/shared/lib/paleo-queries';

import { allChildren, focusedPath, overview, root } from './branches';
import type { Move } from './camera';
import { openExploration, type Selection, type Snapshot } from './exploration';
import { Inspector } from './inspector';
import { pathOf, type Vertex } from './layout';
import { Search } from './search';
import { styles as s } from './styles';
import { Tree } from './tree';

interface EvolutionProps {
  locale: PaleoLanguage;
  genus: string;
  initial: Selection;
}

export function Evolution({ locale, genus, initial }: EvolutionProps) {
  const t = useTranslations('Evolution');
  const client = useQueryClient();
  const counts = useQuery(paleoQueries.taxa(genus || root, locale));
  const [{ move, ...state }, update] = useState<Selection & { move: Move }>({
    ...initial,
    move: { focus: initial.selected.at(-1) ?? '' },
  });
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState<{ next: Selection; move: Move } | null>(null);
  const [resetKey, resetSearch] = useState(0);
  const snapshot = useRef<Snapshot>({ ...initial });
  const request = useRef(0);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    let active = true;
    let close: (() => void) | undefined;
    queueMicrotask(() => {
      if (!active) return;
      const entry = openExploration(snapshot.current);
      close = entry.close;
      const saved = entry.saved;
      if (saved) {
        snapshot.current = saved;
        update({
          route: saved.route,
          genusFocus: saved.genusFocus,
          opened: saved.opened,
          selected: saved.selected,
          full: saved.full,
          revealed: saved.revealed,
          move: saved.camera ? { restore: saved.camera } : { focus: saved.selected.at(-1) ?? '' },
        });
      }
      setReady(true);
    });
    return () => {
      active = false;
      close?.();
    };
  }, []);
  // Keep the selected lineage available even when a parent is folded.
  const opened = new Set(state.opened);
  const needed = new Set([root, ...opened, ...state.selected.slice(0, -1)]);
  const queries = useQueries({ queries: [...needed].map((key) => allChildren(key, locale)) });
  const branches = new Map<string, Branch>();
  for (const query of queries) if (query.data) branches.set(query.data.root.key, query.data);
  const lineage = state.selected.flatMap((key, i) => {
    const parent = state.selected[i - 1];
    const node = parent
      ? branches.get(parent)?.items.find((n) => n.key === key)
      : branches.get(key)?.root;
    return node ? [node] : [];
  });
  const selected = lineage.at(-1);
  const full = new Set(state.full);
  const revealed = new Set(state.revealed);
  const ancestors = new Set(state.genusFocus ? state.route.slice(0, -1) : []);
  const visible = new Map<string, Branch>();
  for (const [key, branch] of branches) {
    const onPath = ancestors.has(key);
    const items = branch.items.filter(
      (child) =>
        full.has(key) ||
        child.kind === 'clade' ||
        revealed.has(child.key) ||
        (onPath && (child.placement !== 'incertae sedis' || child.key === state.genusFocus))
    );
    visible.set(key, { ...branch, items });
  }
  function locate(path: string[]) {
    const target = path.at(-1);

    void reveal({
      ...state,
      opened: [...new Set([...state.opened, ...path.slice(0, -1)])],
      selected: path,
      full: state.full,
      revealed: target && !revealed.has(target) ? [...state.revealed, target] : state.revealed,
    });
  }
  function commit(next: Selection, move: Move) {
    request.current++;
    setPending(false);
    setFailed(null);
    Object.assign(snapshot.current, next);
    update({ ...next, move });
  }
  async function reveal(next: Selection, move: Move = { focus: next.selected.at(-1) ?? '' }) {
    const id = ++request.current;
    setPending(true);
    setFailed(null);
    try {
      await Promise.all(next.opened.map((key) => client.fetchQuery(allChildren(key, locale))));
      if (id === request.current) commit(next, move);
    } catch {
      if (id === request.current) {
        setFailed({ next, move });
        setPending(false);
      }
    }
  }
  function expand(row: Vertex, selected: string[], more = false) {
    const key = row.node.key;
    const next = {
      ...state,
      opened: row.open ? state.opened : [...state.opened, key],
      selected,
      full: full.has(key) || (!more && ancestors.has(key)) ? state.full : [...state.full, key],
    };
    if (row.open) commit(next, { anchor: key });
    else void reveal(next, { anchor: key });
  }
  function select(row: Vertex) {
    if (row.node.key === state.selected.at(-1) && row.genera > 0 && row.omitted === 0) {
      toggleGenera(row);
      return;
    }
    const selected = pathOf(row).map((item) => item.node.key);
    if (
      row.node.kind === 'clade' &&
      (!row.open || (row.omitted > 0 && !ancestors.has(row.node.key)))
    ) {
      expand(row, selected);
      return;
    }
    commit({ ...state, selected }, {});
  }
  function toggleGenera(row: Vertex) {
    if (row.omitted > 0) {
      expand(row, state.selected, true);
      return;
    }
    const key = row.node.key;
    const direct = new Set(
      branches
        .get(key)
        ?.items.filter((child) => child.kind === 'genus')
        .map((child) => child.key)
    );
    commit(
      {
        ...state,
        full: state.full.filter((k) => k !== key),
        revealed: state.revealed.filter((k) => !direct.has(k)),
      },
      { anchor: key }
    );
  }
  function toggle(row: Vertex) {
    const key = row.node.key;
    if (!row.open) {
      expand(row, state.selected);
      return;
    }
    const hidden = new Set<string>();
    function hide(parent: string) {
      for (const child of branches.get(parent)?.items ?? []) {
        hidden.add(child.key);
        hide(child.key);
      }
    }
    hide(key);
    commit(
      {
        full: state.full.filter((k) => k !== key && !hidden.has(k)),
        route: state.route,
        genusFocus: state.genusFocus,
        revealed: state.revealed,
        opened: state.opened.filter((k) => k !== key && !hidden.has(k)),
        selected: state.selected,
      },
      { anchor: key }
    );
  }
  function reset() {
    if (location.search) history.replaceState({ ...history.state }, '', location.pathname);
    resetSearch((k) => k + 1);
    void reveal(
      { opened: overview, genusFocus: null, route: [], selected: [], full: [], revealed: [] },
      { reset: true }
    );
  }
  const error = queries.find((q) => q.isError);
  return (
    <div className={s.page}>
      <header className={s.lead}>
        <div>
          <div className={s.kicker}>{t('section')}</div>
          <h1>{t('title')}</h1>
          <p>{t.rich('intro', { root: () => <i lang="la">Dinosauria</i> })}</p>
        </div>
        <div className={s.stats}>
          <div>
            <b>{counts.data?.genera.toLocaleString(locale) ?? '–'}</b>
            {t('genera')}
          </div>
          <div>
            <b>{counts.data?.clades ?? '–'}</b>
            {t('groups')}
          </div>
        </div>
      </header>
      <div className={s.commands}>
        <Search
          key={resetKey}
          locale={locale}
          choose={(hit) => void reveal(focusedPath(hit.path, hit.kind))}
        />
        <button onClick={reset}>{t('reset')}</button>
      </div>
      {pending && (
        <span className={s.notice} role="status">
          {t('loading')}
        </span>
      )}
      {(failed || error || counts.isError) && (
        <div role="alert">
          {t('error')}{' '}
          <RetryButton
            onRetry={() => {
              if (failed) void reveal(failed.next, failed.move);
              if (error) void error.refetch();
              if (counts.isError) void counts.refetch();
            }}
          >
            {t('retry')}
          </RetryButton>
        </div>
      )}
      {ready && branches.size === needed.size ? (
        <Tree
          branches={visible}
          opened={opened}
          move={move}
          route={state.route}
          genusFocus={state.genusFocus}
          save={(view) => {
            snapshot.current.camera = view;
          }}
          selected={state.selected}
          locate={() => locate(state.selected)}
          toggle={toggle}
          toggleGenera={toggleGenera}
          select={select}
          inspector={
            selected && (
              <Inspector
                locale={locale}
                node={selected}
                clear={() =>
                  commit(
                    {
                      ...state,
                      selected: [],
                    },
                    {}
                  )
                }
                locate={(index) => locate(state.selected.slice(0, index + 1))}
                path={lineage}
              />
            )
          }
        />
      ) : (
        <div className={s.port} role="status">
          {!error && (
            <>
              <span className="sr-only">{t('loading')}</span>
              <Skeleton className="h-full" />
            </>
          )}
        </div>
      )}
      <p className={s.note}>{t('note')}</p>
    </div>
  );
}
