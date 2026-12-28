import { readdirSync, readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';

import stylelint from 'stylelint';

import { findViolation, knownZone, src } from './architecture-rules.mjs';

const packageStyles = new Set(['tailwindcss', 'tw-animate-css', 'shadcn/tailwind.css']);
const externalUrl = /^(?:https?:|\/\/|data:)/i;
const importRule = /^import$/i;
const quotedPath = /^(['"])([^'"]+)\1/;
const urlPath = /^url\(\s*(?:(['"])([^'"]+)\1|([^\s'")]+))\s*\)/i;
const suffix = /[?#]/;

function localPath(source, params) {
  const match = quotedPath.exec(params) ?? urlPath.exec(params);
  const path = match?.[2] ?? match?.[3];
  if (!path || path.includes('\\'))
    throw new Error('Unsupported CSS import in ' + source + ': ' + params);
  if (packageStyles.has(path) || externalUrl.test(path)) return;
  const [file] = path.split(suffix);
  if (file.startsWith('@/')) return posix.join(src, file.slice(2));
  if (file.startsWith('/')) return file;
  return posix.join(posix.dirname(source), file);
}

async function dependencies(directory, source) {
  const paths = [];
  // Use Stylelint's CSS parser so comments and strings cannot introduce fake edges.
  const name = 'dinowiki/css-imports';
  const plugin = stylelint.createPlugin(name, () => (root) => {
    root.walkAtRules(importRule, (rule) => {
      const target = localPath(source, rule.params);
      if (target) paths.push(target);
    });
  });
  const result = await stylelint.lint({
    code: readFileSync(resolve(directory, source), 'utf8'),
    config: { plugins: [plugin], rules: { [name]: true } },
  });
  if (result.errored) throw new Error(source + ' ' + result.report);
  return paths;
}

export async function inspectStyles(directory, report) {
  const graph = new Map();
  for (const file of readdirSync(resolve(directory, src), { recursive: true })) {
    if (!file.endsWith('.css')) continue;
    const source = src + file;
    if (!knownZone(source)) report('zone', source);
    graph.set(source, await dependencies(directory, source));
  }
  const done = new Set();
  const active = new Set();
  function visit(source) {
    if (done.has(source)) return;
    active.add(source);
    for (const target of graph.get(source)) {
      if (!graph.has(target)) {
        report('unresolved', source, target);
        continue;
      }
      const rule = findViolation(source, { module: target, resolved: target });
      if (rule) report(rule, source, target);
      if (active.has(target)) report('css-cycle', source, [...active, target].join(' → '));
      else visit(target);
    }
    active.delete(source);
    done.add(source);
  }
  for (const source of [...graph.keys()].sort()) visit(source);
}
