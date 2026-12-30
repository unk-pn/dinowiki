import type { Branch, BranchNode } from '@dinowiki/contracts';

import { root } from './branches';

export interface Vertex {
  node: BranchNode;
  x: number;
  y: number;
  depth: number;
  parent?: Vertex;
  width: number;
  open: boolean;
  rise: number;
  omitted: number;
  genera: number;
}
export interface Plate {
  rows: Vertex[];
  byKey: Map<string, Vertex>;
  width: number;
  height: number;
}

export function pathOf(row?: Vertex) {
  const path: Vertex[] = [];
  while (row) {
    path.unshift(row);
    row = row.parent;
  }
  return path;
}

export function layout(
  branches: Map<string, Branch>,
  width: number,
  measure: (node: BranchNode) => number,
  opened = new Set(branches.keys())
): Plate {
  const mobile = width < 620;
  const gap = mobile ? 62 : 66;
  const margin = mobile ? 43 : 48;
  const widths: number[] = [];
  const spans: number[] = [];
  const rows: Vertex[] = [];
  const byKey = new Map<string, Vertex>();
  let leaves = 0;
  function visit(node: BranchNode, depth: number, parent?: Vertex): Vertex {
    const branch = opened.has(node.key) ? branches.get(node.key) : undefined;
    const children = branch?.items ?? [];
    const omitted = (branch?.total ?? 0) - children.length;
    const genera = omitted + children.filter((child) => child.kind === 'genus').length;
    const row: Vertex = {
      node,
      x: 0,
      y: 0,
      depth,
      width: Math.max(measure(node), genera ? 110 : 0),
      open: !!branch,
      omitted,
      genera,
      rise: 0,
      ...(parent && { parent }),
    };
    rows.push(row);
    byKey.set(node.key, row);
    widths[depth] = Math.max(83, widths[depth] ?? 0, row.width);
    // A broad fork needs more horizontal room. Count only direct children
    // so opening a distant branch cannot stretch every preceding level.
    const fanHeight = Math.max(0, children.length - 1) * gap;
    spans[depth] = Math.max(spans[depth] ?? 0, fanHeight * 1.5);
    const kids = children.map((child) => visit(child, depth + 1, row));
    row.y = kids[0] ? (kids[0].y + (kids.at(-1)?.y ?? 0)) / 2 : margin + leaves++ * gap;
    row.rise = kids[0] ? row.y - kids[0].y : 0;
    return row;
  }
  visit(branches.get(root)?.root ?? { key: root, displayName: root, kind: 'clade' }, 0);
  const edge = mobile ? 16 : 29;
  const offsets = [edge];
  const min = mobile ? 153 : Math.min(345, Math.max(181, (width - 2 * edge - 178) / 3));
  for (const [depth, labelWidth] of widths.entries()) {
    const nextWidth = widths[depth + 1] ?? 0;
    // Leave space for the next fork, including its captions, as in the
    // prototype. Further levels can extend freely beyond the viewport.
    const available = mobile ? width - 2 * edge - nextWidth : width / 2 - edge - nextWidth;
    const limit = Math.min(480, available);
    const span = Math.max(min, labelWidth + (mobile ? 32 : 48), Math.min(limit, spans[depth] ?? 0));
    offsets.push((offsets.at(-1) ?? edge) + span);
  }
  let right = width;
  for (const row of rows) {
    row.x = offsets[row.depth] ?? edge;
    right = Math.max(right, row.x + row.width + edge);
  }
  return { rows, byKey, width: right, height: margin * 2 + (leaves - 1) * gap + 10 };
}

// Keep the prototype's midpoint controls. For steep upward fans, split
// the curve at the caption edge. Every sibling uses the same horizontal
// controls and a proportional rise, keeping their vertical order intact.
export function curve(row: Vertex) {
  const p = row.parent;
  if (!p) return '';
  const mid = (p.x + row.x) / 2;
  const dy = row.y - p.y;
  // At the highest safe rise, evaluate the horizontal coordinate of
  // the prototype's cubic. All upward siblings share this clearance.
  // Compact forks have a caption above and a genus count below the dot.
  const clearance = p.genera ? 4 : 8;
  const t = Math.min(1, Math.sqrt(clearance / (3 * p.rise)));
  const clear = (row.x - p.x) * t * (1.5 - 1.5 * t + t * t) >= p.width;
  const split = (dy < 0 || p.genera > 0) && !clear ? p.width : 0;
  const x = p.x + split;
  const y = p.y + (split ? (dy * clearance) / p.rise : 0);
  const bend = (x + row.x) / 2;
  const shoulder = Math.min(split / 3, (row.x - x) / 4);
  const slope = split ? ((y - p.y) * shoulder * 2) / split : 0;
  return `M${p.x} ${p.y}C${p.x + split / 2} ${p.y} ${x - shoulder} ${y - slope} ${x} ${y}C${split ? x + shoulder : mid} ${y + slope} ${bend} ${row.y} ${row.x} ${row.y}`;
}
