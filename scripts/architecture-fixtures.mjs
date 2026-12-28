import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';

const webSource = 'apps/web/src/';
const catalog = webSource + 'app/[locale]/(public)/catalog/';
const validFiles = {
  [webSource + 'features/a/literal.ts']: "import('./private'); import(`@/shared/util`);",
  [webSource + 'features/a/literal.test.ts']: "const path='./private'; import(path);",
  [webSource + 'app/node.ts']: "import 'fs'; import 'node:path';",
  [webSource + 'app/browser.ts']:
    "'use client'; import type { Stats } from 'fs'; import '@/shared/util';",
  [webSource + 'features/a/entry.css']:
    `/* @import '../b/not-real.css'; */ @import "parts/base.css" layer(base); @import "@/shared/theme.css";`,
  [webSource + 'features/a/parts/base.css']: `@import url('../../../shared/theme.css') screen;`,
  [webSource + 'shared/theme.css']: '@import url(./tokens.css);',
  [webSource + 'shared/tokens.css']: ':root { color: red }',

  [catalog + 'page.tsx']:
    "import { Catalog } from '@/features/catalog'; export default () => <Catalog />;",
  [catalog + '[genus]/page.tsx']:
    "import { GenusRecord } from '@/features/genus'; export default () => <GenusRecord />;",
  [webSource + 'features/catalog/index.ts']:
    "export { Catalog } from './catalog'; export { CatalogLoading } from './loading-results'; export { pageSize, parseCatalogParams } from './params';",
  [webSource + 'features/catalog/catalog.tsx']:
    "'use client'; export function Catalog(){return null}",
  [webSource + 'features/catalog/loading-results.tsx']:
    'export function CatalogLoading(){return null}',
  [webSource + 'features/catalog/params.ts']:
    'export const pageSize=24; export function parseCatalogParams(){}',
  [webSource + 'features/genus/index.ts']: "export { GenusRecord } from './record';",
  [webSource + 'features/genus/record.tsx']:
    "'use client'; export function GenusRecord(){return null}",
  [webSource + 'shared/lib/query-client.ts']: 'export const client = 1;',
  [webSource + 'app/providers.tsx']: "'use client'; import '@/shared/lib/query-client';",
  [webSource + 'app/layout.tsx']: "import './providers'; import 'next-intl/server';",
  [webSource + 'shared/lib/illustrations.ts']: 'export const registry = {};',
  [webSource + 'shared/lib/genus-imagery.ts']: "import './illustrations';",
  [webSource + 'shared/components/ui/button.tsx']: 'export const button=1;',
  [webSource + 'i18n/request.ts']: "import 'next-intl/server';",
  [webSource + 'shared/sample.test.ts']: "import './util';",

  'apps/web/tsconfig.json': JSON.stringify({
    compilerOptions: {
      paths: {
        '@/*': ['./src/*'],
        '@dinowiki/contracts': ['../../packages/contracts/index.ts'],
      },
    },
  }),
  'packages/contracts/index.ts': 'export type Item = number;',
  'apps/api/index.ts': 'export const value = 1;',
  [webSource + 'shared/util.ts']: 'export const value = 1;',
  [webSource + 'features/a/private.ts']: 'export const value = 1;',
  [webSource + 'features/a/index.ts']:
    "import './private'; import '@/shared/util'; export type Item = number; export const value = 1;",
  [webSource + 'features/b/index.ts']: 'export const value = 1;',
  [webSource + 'features/b/types.ts']:
    "import type { Other } from './other'; export interface Model { next?: Other }",
  [webSource + 'features/b/other.ts']:
    "import type { Model } from './types'; export interface Other { next?: Model }",
  [webSource + 'features/b/server.ts']: 'export const value = 1;',
  [webSource + 'features/a/client.ts']: 'export const value = 1;',
  [webSource + 'app/slots.ts']: "import '@/features/b/server'; import '@/features/a/client';",
  [webSource + 'app/page.ts']:
    "import '@/features/a'; import '@/features/b'; import type { Item } from '@dinowiki/contracts';",
};

// Each negative case must fail at the expected source for the intended reason.
const invalidImports = [
  ['app/node-only', "'use client'; import 'node:test';", 'client-server'],

  ['features/a/variable', "const path='../b'; import(path);", 'computed-import'],
  ['features/a/concat', "import('../' + 'b');", 'computed-import'],
  ['features/a/interpolate', "const name='b'; import(`../${name}`);", 'computed-import'],
  ['app/node-client', "'use client'; import 'fs';", 'client-server'],
  ['app/node-prefix', "'use client'; import 'node:fs/promises';", 'client-server'],
  ['app/node-indirect', "'use client'; import './node-relay';", 'client-server'],
  ['app/node-indirect-prefix', "'use client'; import './node-relay-prefix';", 'client-server'],

  ['features/a/self', "import './index';", 'self-entry'],
  ['features/a/registry', "import '@/shared/lib/illustrations';", 'registry'],
  ['shared/lib/view', "import '../components/ui/button';", 'infrastructure'],
  ['shared/production', "import './sample.test';", 'test-only'],
  ['i18n/bridge', "import '@/features/a';", 'shared'],
  ['features/a/outside', "import '../../bridge';", 'outside'],
  ['features/catalog/server', 'export const x=1;', 'unapproved-entry'],
  ['app/client', "'use client'; import './relay';", 'client-server'],
  ['app/lazy', "'use client'; import('@/i18n/request');", 'client-server'],
  ['app/secret', "'use client'; import '@/features/b/server';", 'client-server'],

  ['features/b/type', "import type { Item } from '@/features/a';", 'independent'],
  ['features/b/reexport', "export { value } from '../a/private';", 'independent'],
  ['features/b/dynamic', "import('@/features/a');", 'independent'],
  ['features/b/alias', "import '@/features/a/private';", 'independent'],
  ['features/b/direct', "import '../a';", 'independent'],
  ['app/internal', "import '@/features/a/private';", 'private'],
  ['shared/bad', "import '@/features/a';", 'shared'],
  ['shared/app', "import '@/app/page';", 'shared'],
  ['features/a/app', "import '@/app/page';", 'upstream'],
  ['app/missing', "import '@/missing';", 'unresolved'],
  ['app/backend', "import '../../../api/index';", 'workspace'],
  ['app/contracts', "import '../../../../packages/contracts/index';", 'contracts-entry'],
  ['app/cycle', "import './cycle2';", 'runtime-cycle'],
].map(([path, code, rule]) => [webSource + path + '.ts', code, rule]);

const invalidFiles = [
  ...invalidImports,
  ['apps/web/next.config.ts', "const name='config'; import(name);", 'computed-import'],

  [webSource + 'app/node-relay.ts', "export { readFile } from 'fs/promises';"],
  [webSource + 'app/node-relay-prefix.ts', "export { readFile } from 'node:fs';"],
  [webSource + 'features/a/parts/base.css', "@import url('../../b/page.css');", 'independent'],
  [webSource + 'features/b/page.css', '.page { color: blue }'],
  [webSource + 'shared/bad.css', "@import '@/features/a/entry.css';", 'shared'],
  [webSource + 'features/a/up.css', "@import '../../app/site.css';", 'upstream'],
  [webSource + 'app/site.css', "@import '../features/b/page.css';", 'private'],
  [webSource + 'shared/missing.css', "@import './unknown.css';", 'unresolved'],
  [webSource + 'shared/loop-a.css', "@import './loop-b.css';"],
  [webSource + 'shared/loop-b.css', "@import './loop-c.css';"],
  [webSource + 'shared/loop-c.css', "@import './loop-a.css';", 'css-cycle'],
  [webSource + 'shared/self.css', "@import './self.css';", 'css-cycle'],

  [webSource + 'app/reexport.ts', "export {x} from './back';"],
  [webSource + 'app/back.ts', "import './reexport'; export const x=1;", 'runtime-cycle'],
  [webSource + 'features/genus/record.tsx', 'export function GenusRecord(){return null}'],
  [webSource + 'bridge.ts', "import '@/app/page';", 'zone'],
  [webSource + 'app/relay.ts', "export * from 'next-intl/server';"],
  [
    webSource + 'app/providers.tsx',
    "'use client'; import './indirect'; import '@/shared/lib/query-client';",
    'provider',
  ],
  [webSource + 'app/indirect.ts', "import '@/features/catalog';"],
  [webSource + 'shared/lib/query-client.ts', "import './paleo-queries';"],
  [webSource + 'shared/lib/paleo-queries.ts', 'export const data=0;'],
  [catalog + 'page.tsx', "import type {Catalog} from '@/features/catalog';", 'composition'],
  [catalog + '[genus]/page.tsx', "import {GenusRecord} from '@/features/genus';", 'composition'],
  [webSource + 'features/genus/index.ts', "export * from './record';", 'surface'],
  [webSource + 'features/catalog/index.ts', '', 'surface'],

  ['apps/api/bad.ts', "import '../web/src/app/page';", 'workspace'],
  ['packages/contracts/app.ts', "import '../../apps/api/index';", 'contracts'],
  ['packages/contracts/react.ts', "import 'react';", 'contracts'],
  ['packages/contracts/next.ts', "import 'next';", 'contracts'],
  ['packages/contracts/express.ts', "import 'express';", 'contracts'],
];

function writeFixture(directory, path, code) {
  const file = resolve(directory, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, code);
}

export async function verifyBoundaries(inspectGraph) {
  const directory = mkdtempSync(resolve(tmpdir(), 'dinowiki-graph-'));
  try {
    for (const [path, code] of Object.entries(validFiles)) writeFixture(directory, path, code);
    assert.deepEqual(await inspectGraph(directory), []);
    // A project must not go green if both a route import and its feature disappear.
    const genusRoot = webSource + 'features/genus/';
    rmSync(resolve(directory, genusRoot), { recursive: true });
    writeFixture(directory, catalog + '[genus]/page.tsx', 'export default () => null;');
    const catalogEntry = webSource + 'features/catalog/index.ts';
    writeFixture(
      directory,
      catalogEntry,
      validFiles[catalogEntry] + "export { Catalog as Internal } from './catalog';"
    );
    writeFixture(directory, catalog + 'page.tsx', "import '@/features/catalog';");
    const missing = await inspectGraph(directory);
    for (const source of [catalogEntry, genusRoot + 'index.ts']) {
      assert(
        missing.some((v) => v.rule === 'surface' && v.source === source),
        source
      );
    }
    for (const source of [catalog + 'page.tsx', catalog + '[genus]/page.tsx']) {
      assert(
        missing.some((v) => v.rule === 'composition' && v.source === source),
        source
      );
    }
    writeFixture(directory, webSource + 'app/cycle2.ts', "import './cycle';");
    for (const [path, code] of invalidFiles) writeFixture(directory, path, code);
    const violations = await inspectGraph(directory);
    assert(
      violations.some((v) => v.rule === 'implementation' && v.source === genusRoot + 'index.ts')
    );
    for (const suffix of ['features/catalog/index.ts', 'shared/lib/paleo-queries.ts']) {
      assert(
        violations.some((v) => v.rule === 'provider' && v.target.endsWith(suffix)),
        'Missing transitive provider check: ' + suffix
      );
    }
    assert(
      violations.some(
        (v) =>
          v.rule === 'client-server' &&
          v.target.includes('app/relay.ts') &&
          v.target.endsWith('next-intl/server')
      )
    );
    const missingRules = invalidFiles
      .filter(
        ([path, , expected]) =>
          expected && !violations.some(({ rule, source }) => rule === expected && source === path)
      )
      .map(([path, , rule]) => [rule, path]);
    assert.deepEqual(missingRules, []);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
