import { expect, test } from 'bun:test';

import type { Branch, BranchNode } from '@dinowiki/contracts';

import { zoomAt } from './camera';
import { layout, pathOf } from './layout';

test('keeps the same world point under the cursor', () => {
  const next = zoomAt({ x: -40, y: 20, z: 2 }, { x: 120, y: 80 }, 0.5);
  expect(next.x + 80 * next.z).toBe(120);
  expect(next.y + 30 * next.z).toBe(80);
});
test('keeps all leaves, measured columns and intermediate ancestors', () => {
  const node = (key: string): BranchNode => ({ kind: 'clade', displayName: key, key });
  const branch = (key: string, items: BranchNode[]): Branch => ({
    items,
    total: items.length,
    root: node(key),
    next: null,
    parent: null,
  });
  const leaves = Array.from({ length: 200 }, (_, i) => node('leaf' + i));
  const branches = new Map([
    ['Dinosauria', branch('Dinosauria', [node('group')])],
    ['group', branch('group', leaves)],
  ]);
  for (const width of [320, 1200]) {
    const plate = layout(branches, width, () => 250);
    expect(plate.rows.length).toBe(202);
    expect(plate.height).toBeGreaterThan(12000);
    const children = plate.rows.filter((row) => row.depth === 2);
    expect(new Set(children.map((row) => row.x)).size).toBe(1);
    expect(plate.byKey.get('group')?.y).toBe(
      (Math.min(...children.map((row) => row.y)) + Math.max(...children.map((row) => row.y))) / 2
    );
    if (width === 1200) expect(plate.rows.at(-1)?.x).toBeLessThan(width - 250);
    expect(pathOf(plate.byKey.get('leaf199')).map((n) => n.node.key)).toEqual([
      'Dinosauria',
      'group',
      'leaf199',
    ]);
    for (const row of plate.rows)
      if (row.parent) expect(row.x - row.parent.x).toBeGreaterThan(row.parent.width);
  }
});
