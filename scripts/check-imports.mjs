import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';

import { checkImports, layout } from './import-order.mjs';

const orderError = /review import order/;
const effectError = /review side effects/;
const block = readFileSync(layout, 'utf8');
checkImports(layout, block);
const css = "import '../globals.css';";
const provider = "import { Providers } from '../providers';";
assert.throws(
  () =>
    checkImports(
      layout,
      block.replace(css, '').replace(provider, provider + '\n' + css)
    ),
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
    () =>
      checkImports(
        fixture,
        "import z from 'z';" + statement + "import a from 'a';"
      ),
    effectError
  );
}

for (const path of globSync(
  [
    '*.{js,mjs,cjs}',
    'scripts/**/*.{js,mjs,cjs}',
    '{apps,packages}/**/*.{ts,tsx,mts,cts,js,mjs,cjs,jsx}',
  ],
  {
    exclude: [
      '**/node_modules/**',
      '**/.next/**',
      '**/out/**',
      '**/build/**',
      '**/coverage/**',
      '**/next-env.d.ts',
    ],
  }
)) {
  const name = path.split(sep).join('/');
  if (name !== layout) checkImports(name, readFileSync(path, 'utf8'));
}
