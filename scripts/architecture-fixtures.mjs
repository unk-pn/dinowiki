import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';

const webSource = 'apps/web/src/';
const validFiles = {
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
  [webSource + 'app/slots.ts']:
    "import '@/features/b/server'; import '@/features/a/client';",
  [webSource + 'app/page.ts']:
    "import '@/features/a'; import '@/features/b'; import type { Item } from '@dinowiki/contracts';",
};

// Each negative case must fail at the expected source for the intended reason.
const invalidImports = [
  [
    'features/b/type',
    "import type { Item } from '@/features/a';",
    'independent',
  ],
  [
    'features/b/reexport',
    "export { value } from '../a/private';",
    'independent',
  ],
  ['features/b/dynamic', "import('@/features/a');", 'independent'],
  ['features/b/alias', "import '@/features/a/private';", 'independent'],
  ['features/b/direct', "import '../a';", 'independent'],
  ['app/internal', "import '@/features/a/private';", 'private'],
  ['shared/bad', "import '@/features/a';", 'shared'],
  ['shared/app', "import '@/app/page';", 'shared'],
  ['features/a/app', "import '@/app/page';", 'upstream'],
  ['app/missing', "import '@/missing';", 'unresolved'],
  ['app/backend', "import '../../../api/index';", 'workspace'],
  [
    'app/contracts',
    "import '../../../../packages/contracts/index';",
    'contracts-entry',
  ],
  ['app/cycle', "import './cycle2';", 'runtime-cycle'],
].map(([path, code, rule]) => [webSource + path + '.ts', code, rule]);

const invalidFiles = [
  ...invalidImports,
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

export function verifyBoundaries(inspectGraph) {
  const directory = mkdtempSync(resolve(tmpdir(), 'dinowiki-graph-'));
  try {
    for (const [path, code] of Object.entries(validFiles))
      writeFixture(directory, path, code);
    assert.deepEqual(inspectGraph(directory), []);
    writeFixture(directory, webSource + 'app/cycle2.ts', "import './cycle';");
    for (const [path, code] of invalidFiles)
      writeFixture(directory, path, code);
    const violations = inspectGraph(directory);
    for (const [path, , expectedRule] of invalidFiles) {
      assert(
        violations.some(
          ({ rule, source }) => rule === expectedRule && source === path
        ),
        'Expected ' +
          expectedRule +
          ' in ' +
          path +
          ', received ' +
          JSON.stringify(violations)
      );
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
