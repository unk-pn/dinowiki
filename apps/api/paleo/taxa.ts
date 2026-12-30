import type { BranchNode, TaxaResponse } from '@dinowiki/contracts';

import type { createBranches } from './context';

function normalize(value: string) {
  return value.trim().normalize('NFKC').toLowerCase().replaceAll('ё', 'е');
}

export function createTaxaSearch(branch: ReturnType<typeof createBranches>) {
  const index: { node: BranchNode; path: string[]; names: string[] }[] = [];
  let genera = 0;
  function visit(node: BranchNode, ancestors: string[]) {
    const path = [...ancestors, node.key];
    index.push({ node, path, names: [normalize(node.key), normalize(node.displayName)] });
    if (node.kind === 'genus') genera++;
    else for (const child of branch(node.key, 0, 'all')?.items ?? []) visit(child, path);
  }
  const root = branch('Dinosauria');
  if (root) visit(root.root, []);
  return function search(value: string): TaxaResponse {
    const q = normalize(value);
    const items = index
      .flatMap(({ node, path, names }) => {
        const score = Math.min(
          ...names.map((name) =>
            name === q ? 0 : name.startsWith(q) ? 1 : name.includes(q) ? 2 : 3
          )
        );
        return score === 3 ? [] : [{ score, node, path }];
      })
      .sort((a, b) => a.score - b.score || a.node.key.localeCompare(b.node.key, 'en'))
      .slice(0, 10)
      .map(({ node, path }) => ({ ...node, path }));
    return { genera, clades: index.length - genera, items };
  };
}
