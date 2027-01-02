import { isDeepStrictEqual } from 'node:util';

import ts from 'typescript';

export const layout = 'apps/web/src/app/[locale]/layout.tsx';
const stylesheet = /\.css(?:[?#]|$)/i;
const layoutOrder = [
  '@/i18n/routing',
  'next',
  'next-intl',
  'next/navigation',
  '../globals.css',
  '../providers',
  'next/font/local',
];

const catalog = 'apps/web/src/features/catalog/';
const moduleOrders = new Map([
  ['apps/web/src/features/credits/styles.ts', ['./credits.module.css']],
  ['apps/web/src/features/evolution/styles.ts', ['./tree.module.css']],
  ['apps/web/src/features/periods/styles.ts', ['./periods.module.css']],
  ['apps/web/src/features/genus/styles.ts', ['./atlas.module.css']],
  [
    'apps/web/src/app/[locale]/shell/shell.tsx',
    [
      'lucide-react',
      'next/navigation',
      'next-intl',
      'radix-ui',
      'react',
      'react-dom',
      '@/i18n/navigation',
      '@/shared/components/site-footer',
      '@/shared/components/ui/button',
      '@/shared/components/ui/tooltip',
      '@/shared/lib/utils',
      './shell.module.css',
      './shell-navigation',
      './shell-settings',
      './use-shell-header-height',
    ],
  ],
  [
    catalog + 'catalog-results.tsx',
    [
      'next-intl',
      'react',
      '@dinowiki/contracts',
      '@/i18n/navigation',
      '@/shared/components/paleo/genus-image',
      '@/shared/components/paleo/genus-link',
      '@/shared/components/paleo/image-credits',
      '@/shared/components/paleo/taxon-name',
      '@/shared/components/ui/button',
      '@/shared/components/ui/pagination',
      '@/shared/lib/genus-imagery',
      '@/shared/lib/utils',
      './catalog.module.css',
      './params',
    ],
  ],
  [
    catalog + 'catalog.tsx',
    [
      'next-intl',
      '@dinowiki/contracts',
      '@/shared/components/ui/label',
      '@/shared/components/ui/retry-button',
      '@/shared/components/ui/search-field',
      '@/shared/lib/utils',
      './catalog.module.css',
      './catalog-results',
      './loading-results',
      './params',
      './use-catalog-navigation',
    ],
  ],
  [
    catalog + 'loading-results.tsx',
    [
      '@/shared/components/ui/label',
      '@/shared/components/ui/search-field',
      '@/shared/components/ui/skeleton',
      '@/shared/lib/utils',
      './catalog.module.css',
      './params',
    ],
  ],
  [
    'apps/web/src/shared/components/paleo/genus-image.tsx',
    [
      'next-intl',
      'react',
      '@/shared/lib/genus-imagery',
      '@/shared/lib/use-history-illustration',
      '@/shared/lib/utils',
      './genus-image.module.css',
    ],
  ],
]);

export function checkImports(path, text) {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest);
  const imports = file.statements.filter(ts.isImportDeclaration);
  const sources = imports.map((node) => node.moduleSpecifier.text);
  if (path === layout && !isDeepStrictEqual(sources, layoutOrder)) {
    throw new Error(path + ': review import order around globals.css');
  }
  const order = moduleOrders.get(path);
  if (order && !isDeepStrictEqual(sources, order)) {
    throw new Error(path + ': review import order around CSS module');
  }
  for (const node of imports) {
    const source = node.moduleSpecifier.text;
    if (path === layout && source === '../globals.css' && !node.importClause) {
      continue;
    }
    if (order && stylesheet.test(source)) {
      const clause = node.importClause;
      if (
        clause?.name?.text === 'styles' &&
        !clause.isTypeOnly &&
        !clause.namedBindings &&
        !node.attributes
      )
        continue;
    }
    if (!node.importClause || stylesheet.test(source)) {
      throw new Error(path + ': review side effects before sorting ' + source);
    }
  }
}
