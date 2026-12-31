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
  shoulder?: number;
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
  opened = new Set(branches.keys()),
  route: readonly string[] = [],
  genusFocus: string | null = null
): Plate {
  const mobile = width < 620;
  const gap = 66;
  const margin = mobile ? 43 : 48;
  const widths: number[] = [];
  const spans: number[] = [];
  const rows: Vertex[] = [];
  const byKey = new Map<string, Vertex>();
  // Each contour records the occupied vertical interval at each relative
  // depth. A leaf reserves space only in its own column.
  interface Band {
    top: number;
    bottom: number;
  }
  const wide = new Set<number>();
  let top = 0;
  let bottom = 0;
  function visit(node: BranchNode, depth: number, parent?: Vertex): Band[] {
    const branch = opened.has(node.key) ? branches.get(node.key) : undefined;
    const children = branch?.items ?? [];
    const omitted = (branch?.total ?? 0) - children.length;
    const onPath = genusFocus && route[depth] === node.key;
    const genera =
      omitted +
      children.filter(
        (child) =>
          child.kind === 'genus' &&
          (!onPath || (child.placement === 'incertae sedis' && child.key !== genusFocus))
      ).length;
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
    // Place the next step just above the middle of the fan. Keep the
    // search order stable while the user explores other branches.
    const next = route[depth] === node.key ? route[depth + 1] : undefined;
    const continuation = children.find((child) => child.key === next);
    const ordered = children.slice();
    if (continuation) {
      const middle = (children.length - 1) / 2;
      const slot =
        depth + 2 === route.length ? Math.floor(middle) : Math.max(0, Math.ceil(middle - 1.5));
      ordered.splice(ordered.indexOf(continuation), 1);
      ordered.splice(slot, 0, continuation);
    }
    const bands: Band[] = [];
    let last = 0;
    for (const child of ordered) {
      const contour = visit(child, depth + 1, row);
      let offset = 0;
      for (const [level, band] of contour.entries()) {
        const previous = bands[level];
        if (previous) offset = Math.max(offset, previous.bottom + gap - band.top);
      }
      last = offset;
      const childRow = byKey.get(child.key);
      if (childRow) childRow.y = offset;
      for (const [level, band] of contour.entries()) {
        bands[level] = {
          top: bands[level]?.top ?? band.top + offset,
          bottom: band.bottom + offset,
        };
      }
    }
    row.rise = last / 2;
    // A fork without a control below the dot can otherwise bend through
    // a longer sibling caption in the same column.
    if (row.rise > gap * 2 || (!genera && row.rise > 0)) wide.add(depth);
    return [
      { top: 0, bottom: genera ? 6 : 0 },
      ...bands.map((band) => ({ top: band.top - row.rise, bottom: band.bottom - row.rise })),
    ];
  }
  visit(branches.get(root)?.root ?? { key: root, displayName: root, kind: 'clade' }, 0);
  for (const row of rows) {
    if (row.parent) row.y += row.parent.y - row.parent.rise;
    top = Math.min(top, row.y);
    bottom = Math.max(bottom, row.y);
  }
  const edge = mobile ? 16 : 29;
  const offsets = [edge];
  const min = mobile ? 153 : Math.min(345, Math.max(181, (width - 2 * edge - 178) / 3));
  for (const [depth, labelWidth] of widths.entries()) {
    const nextWidth = widths[depth + 1] ?? 0;
    // Leave space for the next fork, including its captions, as in the
    // prototype. Further levels can extend freely beyond the viewport.
    const available = mobile ? width - 2 * edge - nextWidth : width / 2 - edge - nextWidth;
    const limit = Math.min(480, available);
    const fan = spans[depth] ?? 0;
    const clearance = fan > gap * 6 ? (mobile ? 138 : 192) : mobile ? 48 : 64;
    const span = Math.max(min, labelWidth + clearance, Math.min(limit, fan));
    offsets.push((offsets.at(-1) ?? edge) + span);
  }
  let right = width;
  for (const row of rows) {
    row.y += margin - top;
    if (wide.has(row.depth)) row.shoulder = widths[row.depth] ?? row.width;
    row.x = offsets[row.depth] ?? edge;
    right = Math.max(right, row.x + row.width + edge);
  }
  return { rows, byKey, width: right, height: margin * 2 + bottom - top + 10 };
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
  const split = p.shoulder ?? ((dy < 0 || p.genera > 0) && !clear ? p.width : 0);
  const x = p.x + split;
  const y = p.y + (split && !p.shoulder ? (dy * clearance) / p.rise : 0);
  const bend = (x + row.x) / 2;
  const shoulder = Math.min(split / 3, (row.x - x) / 4);
  const slope = split ? ((y - p.y) * shoulder * 2) / split : 0;
  return `M${p.x} ${p.y}C${p.x + split / 2} ${p.y} ${x - shoulder} ${y - slope} ${x} ${y}C${split ? x + shoulder : mid} ${y + slope} ${bend} ${row.y} ${row.x} ${row.y}`;
}
