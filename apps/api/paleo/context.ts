import type { TreeNode } from '@open-paleo/types';

import type {
  Branch,
  BranchNode,
  GenusContext,
  GenusSummary,
  PaleoLanguage,
  TaxonomyNode,
} from '@dinowiki/contracts';

import { periodLabels, stageLabels } from '../data/locales/ru/atlas';
import type { loadPaleo } from './load';
import type { DeepReadonly } from './snapshot';
type Paleo = Awaited<ReturnType<typeof loadPaleo>>;

export function createBranches(
  tree: DeepReadonly<TreeNode>,
  summaries: Map<string, GenusSummary>,
  getNode: (key: string) => TaxonomyNode,
  uncertain: ReadonlySet<string> = new Set()
) {
  const children = new Map<string, BranchNode[]>();
  const parents = new Map<string, string>();
  function clade(key: string): BranchNode {
    return { ...getNode(key), kind: 'clade' };
  }
  function visit(nodes: DeepReadonly<TreeNode>, parent?: string) {
    for (const [key, subtree] of Object.entries(nodes)) {
      if (children.has(key)) throw new Error('Repeated classification node ' + key);
      children.set(key, []);
      if (parent) {
        parents.set(key, parent);
        children.get(parent)?.push(clade(key));
      }
      visit(subtree, key);
    }
  }
  visit(tree);
  for (const [key, item] of summaries)
    children.get(item.classification.parent.key)?.push({
      key,
      kind: 'genus',
      displayName: item.displayName,
      ...(uncertain.has(key) && { placement: 'incertae sedis' }),
    });
  for (const items of children.values())
    items.sort((x, y) => x.kind.localeCompare(y.kind) || x.key.localeCompare(y.key));
  return function branch(key: string, offset = 0, preview?: string[] | 'all'): Branch | undefined {
    const items = children.get(key);
    if (!items) return;
    const parent = parents.get(key);
    const page =
      preview === 'all'
        ? items
        : preview
          ? items.filter((item) => preview.includes(item.key))
          : items.slice(offset, offset + 8);
    const next = offset + page.length;
    return {
      root: clade(key),
      parent: parent ? clade(parent) : null,
      items: page,
      total: items.length,
      next: next < items.length ? next : null,
    };
  };
}

export function genusContext(
  paleo: Paleo,
  lang: PaleoLanguage,
  name: string,
  branch: ReturnType<typeof createBranches>,
  stage?: string
): GenusContext | undefined {
  const genus = paleo.getEntity('genera', name, lang);
  if (!genus) return;
  const path = genus.taxonomy;
  const family = path.findLast((key) => paleo.getEntity('clades', key, lang)?.rank === 'family');
  const start = family ?? path.at(-2) ?? genus.parent;
  const branches: Branch[] = [];
  function preview(key: string, current?: string) {
    const first = branch(key);
    if (!first) return;
    const side = first.items.find((item) => item.kind === 'clade' && item.key !== current);
    const examples = ['Irritator', 'Baryonyx'].filter(
      (example) => example !== current && paleo.getEntity('genera', example, lang)?.parent === key
    );
    const alternate =
      side?.key ?? examples[0] ?? first.items.find((item) => item.key !== current)?.key;
    const group = branch(
      key,
      0,
      [current, alternate].filter((value) => value !== undefined)
    );
    if (group) branches.push(group);
    if (current && side) preview(side.key);
  }
  const local = path.slice(path.indexOf(start));
  local.forEach((key, i) => preview(key, local[i + 1] ?? name));
  const stages = Object.entries(paleo.timescale?.stages ?? {}).sort(
    ([, x], [, y]) => y.from_ma - x.from_ma
  );
  const matching = stages.flatMap(([key, age], index) =>
    genus.species.some(
      ({ period: p }) =>
        p.stage?.some((value) => value === key) ||
        (p.from_ma != null &&
          p.to_ma != null &&
          p.from_ma >= p.to_ma &&
          (p.from_ma === p.to_ma
            ? p.from_ma >= age.to_ma && p.to_ma <= age.from_ma
            : p.from_ma > age.to_ma && p.to_ma < age.from_ma))
    )
      ? [index]
      : []
  );
  const requested = stages.findIndex(([key]) => key === stage);
  if (requested >= 0) matching.push(requested);
  const siblings =
    branch(genus.parent, 0, 'all')?.items.filter(
      (item) => item.kind === 'genus' && item.key !== name
    ) ?? [];
  // ICU region labels and sentence boundaries vary between WebKit and Node.
  const regions = new Intl.DisplayNames(lang, { type: 'region' });
  const sentences = new Intl.Segmenter(lang, { granularity: 'sentence' });
  const introduction = Array.from(
    sentences.segment(genus.description.split('\n')[0] ?? ''),
    (part) => part.segment
  )
    .slice(0, 2)
    .join('')
    .trim();
  return {
    introduction,
    species: genus.species.map((s) => ({
      name: s.name,
      countryName:
        s.location?.country && /^[A-Z]{2}$/.test(s.location.country)
          ? (regions.of(s.location.country) ?? null)
          : null,
      authors: s.authors ?? null,
      described: s.described ?? null,
      typeSpecies: s.type_species ?? null,
    })),
    branches,
    chart: paleo.timescale?.chart ?? null,
    stages: stages
      .filter(
        ([key], i) =>
          key === stage || (i >= Math.min(...matching) - 2 && i <= Math.max(...matching) + 2)
      )
      .map(([key, age]) => {
        const examples = siblings
          .flatMap((item) => {
            const s = paleo
              .getEntity('genera', item.key, lang)
              ?.species.find(
                ({ period: p }) =>
                  p.from_ma != null &&
                  p.to_ma != null &&
                  Math.min(p.from_ma, age.from_ma) > Math.max(p.to_ma, age.to_ma)
              );
            return s && s.period.from_ma != null && s.period.to_ma != null
              ? [
                  {
                    genus: item.key,
                    species: s.name,
                    fromMa: s.period.from_ma,
                    toMa: s.period.to_ma,
                  },
                ]
              : [];
          })
          .slice(0, 3);
        const period = age.period.replace(/^(Early|Middle|Late) /, '');
        return {
          key,
          shortName: lang === 'ru' ? stageLabels.get(key) : undefined,
          periodName:
            period === age.period ? undefined : lang === 'ru' ? periodLabels.get(period) : period,
          epoch: age.period,
          fromMa: age.from_ma,
          toMa: age.to_ma,
          examples,
        };
      }),
  };
}
