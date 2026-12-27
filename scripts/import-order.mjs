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

export function checkImports(path, text) {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest);
  const imports = file.statements.filter(ts.isImportDeclaration);
  const sources = imports.map((node) => node.moduleSpecifier.text);
  if (path === layout && !isDeepStrictEqual(sources, layoutOrder)) {
    throw new Error(path + ': review import order around globals.css');
  }
  for (const node of imports) {
    const source = node.moduleSpecifier.text;
    if (path === layout && source === '../globals.css' && !node.importClause) {
      continue;
    }
    if (!node.importClause || stylesheet.test(source)) {
      throw new Error(path + ': review side effects before sorting ' + source);
    }
  }
}
