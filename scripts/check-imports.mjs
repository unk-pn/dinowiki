import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { posix, sep } from 'node:path';

import { checkImports, layout } from './import-order.mjs';

const orderError = /review import order/;
const effectError = /review side effects/;
const staged = process.argv.includes('--staged');
const patterns = [
  '*.{js,mjs,cjs}',
  'scripts/**/*.{js,mjs,cjs}',
  '{apps,packages}/**/*.{ts,tsx,mts,cts,js,mjs,cjs,jsx}',
];
const exclude = [
  '**/node_modules/**',
  '**/.next/**',
  '**/out/**',
  '**/build/**',
  '**/coverage/**',
  '**/next-env.d.ts',
];

function readSource(path) {
  if (!staged) return readFileSync(path, 'utf8');
  return execFileSync('git', ['cat-file', 'blob', ':' + path], { encoding: 'utf8' });
}

function sourcePaths() {
  if (!staged) return globSync(patterns, { exclude }).map((path) => path.split(sep).join('/'));
  // Treat renames as delete/add so the destination is checked even after a pure move.
  const paths = execFileSync(
    'git',
    ['diff', '--cached', '--no-renames', '--name-only', '--diff-filter=AMT', '-z'],
    { encoding: 'utf8' }
  );
  return paths
    .split('\0')
    .filter(
      (path) =>
        patterns.some((pattern) => posix.matchesGlob(path, pattern)) &&
        !exclude.some((pattern) => posix.matchesGlob(path, pattern))
    );
}

const block = readSource(layout);
checkImports(layout, block);
const css = "import '../globals.css';";
const provider = "import { Providers } from '../providers';";
assert.throws(
  () => checkImports(layout, block.replace(css, '').replace(provider, provider + '\n' + css)),
  orderError
);
const fixture = 'sample.ts';
checkImports(fixture, "import z from 'z'; import a from 'a';");
for (const statement of [
  "import './theme.css';",
  "import styles from './theme.module.css';",
  "import 'setup'; import 'reset';",
]) {
  assert.throws(
    () => checkImports(fixture, "import z from 'z';" + statement + "import a from 'a';"),
    effectError
  );
}

const field = 'apps/web/src/features/catalog/loading-results.tsx';
const moduleImport = "import styles from './catalog.module.css';";
const fieldBlock = `import { Label } from '@/shared/components/ui/label';
import { SearchField } from '@/shared/components/ui/search-field';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { cn } from '@/shared/lib/utils';
${moduleImport}
import { pageSize } from './params';`;
checkImports(field, fieldBlock);
for (const invalid of [
  moduleImport + '\n' + fieldBlock.replace(moduleImport, ''),
  fieldBlock.replace(moduleImport, ''),
  fieldBlock.replace('catalog.module.css', 'other.module.css'),
  fieldBlock + '\n' + moduleImport,
  fieldBlock + "\nimport 'setup';",
]) {
  assert.throws(() => checkImports(field, invalid), orderError);
}
for (const replacement of ['import', 'import type styles from', 'import * as styles from']) {
  assert.throws(
    () => checkImports(field, fieldBlock.replace('import styles from', replacement)),
    effectError
  );
}

for (const path of sourcePaths()) {
  if (path !== layout) checkImports(path, readSource(path));
}
