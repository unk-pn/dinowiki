import { expect, test } from 'bun:test';

import type { TreeNode } from '@open-paleo/types';

import { createBranches } from './context';
import { readDataset } from './load';
import type { DeepReadonly } from './snapshot';
test('checks every genus path and the coverage of species ages in the pinned release', async () => {
  const data = await readDataset();
  const genera = Object.values(data.genera);
  expect(genera).toHaveLength(1436);
  let dated = 0,
    unknown = 0;
  for (const genus of genera) {
    let node: DeepReadonly<TreeNode> | undefined = data.tree;
    expect(new Set(genus.taxonomy).size).toBe(genus.taxonomy.length);
    for (const key of genus.taxonomy) node = node?.[key];
    expect(node).toBeDefined();
    expect(genus.taxonomy.at(-1)).toBe(genus.parent);
    for (const { period } of genus.species) {
      if (period.from_ma != null && period.to_ma != null) dated++;
      else unknown++;
    }
  }
  expect([dated, unknown]).toEqual([1508, 28]);
});
test('rejects repeated clades and handles missing branches', () => {
  const label = (key: string) => ({ key, displayName: key });
  expect(() => createBranches({ A: { B: { A: {} } } }, new Map(), label)).toThrow();
  expect(createBranches({}, new Map(), label)('A')).toBeUndefined();
});
