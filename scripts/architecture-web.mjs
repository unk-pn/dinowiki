import { readdirSync, readFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { resolve } from 'node:path';

import ts from 'typescript';

import { knownZone, serverRoot, src, testModule } from './architecture-rules.mjs';

const sourcePattern = /\.[cm]?[jt]sx?$/;
const environmentEntry = /^features\/(catalog|genus)\/(server|client)\.ts$/;
const catalog = src + 'app/[locale]/(public)/catalog/';
const features = {
  catalog: {
    page: catalog + 'page.tsx',
    component: 'Catalog',
    implementation: 'catalog.tsx',
    exports: [
      'catalog:Catalog',
      'loading-results:CatalogLoading',
      'params:pageSize',
      'params:parseCatalogParams',
    ],
  },
  genus: {
    page: catalog + '[genus]/page.tsx',
    component: 'GenusRecord',
    implementation: 'record.tsx',
    exports: ['record:GenusRecord'],
  },
};

function isClient(file) {
  for (const statement of file.statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
    if (statement.expression.text === 'use client') return true;
  }
  return false;
}

function publicNames(file) {
  const names = [];
  for (const statement of file.statements) {
    if (
      !ts.isExportDeclaration(statement) ||
      statement.isTypeOnly ||
      !statement.moduleSpecifier ||
      !statement.exportClause ||
      !ts.isNamedExports(statement.exportClause)
    )
      return [];
    for (const item of statement.exportClause.elements) {
      if (item.isTypeOnly || item.propertyName) return [];
      names.push(statement.moduleSpecifier.text + ':' + item.name.text);
    }
  }
  return names.sort();
}

function renders(file, component, paths) {
  const tags = new Set();
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement) || !paths.has(statement.moduleSpecifier.text)) continue;
    const clause = statement.importClause;
    const bindings = clause?.namedBindings;
    if (!bindings || clause.isTypeOnly || !ts.isNamedImports(bindings)) continue;
    for (const item of bindings.elements) {
      if (!item.isTypeOnly && (item.propertyName ?? item.name).text === component)
        tags.add(item.name.text);
    }
  }
  function visit(node) {
    if (
      (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
      tags.has(node.tagName.text)
    )
      return true;
    return ts.forEachChild(node, visit);
  }
  return visit(file);
}

function checkEntries(files, graph, report) {
  for (const [name, contract] of Object.entries(features)) {
    const root = src + 'features/' + name + '/';
    const entry = root + 'index.ts';
    const file = files.get(entry);
    const expected = contract.exports.map((item) => './' + item).sort();
    if (!file || publicNames(file).join() !== expected.join())
      report('surface', entry, expected.join());
    const implementation = root + contract.implementation;
    const linked = graph
      .get(entry)
      ?.some(
        (edge) => edge.resolved === implementation && !edge.dependencyTypes.includes('type-only')
      );
    const component = files.get(implementation);
    if (
      !linked ||
      !component ||
      !isClient(component) ||
      !component.statements.some(
        (statement) =>
          ts.isFunctionDeclaration(statement) &&
          statement.body &&
          statement.name?.text === contract.component &&
          statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
      )
    )
      report('implementation', entry, implementation);
    const page = files.get(contract.page);
    const paths = new Set(
      graph
        .get(contract.page)
        ?.filter((edge) => edge.resolved === entry && !edge.dependencyTypes.includes('type-only'))
        .map((edge) => edge.module)
    );
    if (!page || isClient(page) || !renders(page, contract.component, paths))
      report('composition', contract.page, entry);
  }
}

const providers = src + 'app/providers.tsx';
const serverImport =
  /^(server-only|next-intl\/server|next\/(headers|root-params|server))(\/|$)|^node:/;

// Ownership includes types. Only runtime edges can pull server code into a client bundle.
function checkClosure(root, graph, report, providerCheck = false) {
  const queue = [[root]];
  const seen = new Set([root]);
  for (const chain of queue) {
    for (const edge of graph.get(chain.at(-1)) ?? []) {
      const target = edge.resolved;
      const path = [...chain, target];
      if (
        providerCheck &&
        (target.startsWith(src + 'features/') ||
          target === src + 'shared/lib/paleo-queries.ts' ||
          (chain.length === 1 &&
            target.startsWith(src) &&
            target !== src + 'shared/lib/query-client.ts'))
      )
        report('provider', root, path.join(' → '));
      if (!providerCheck && edge.dependencyTypes.includes('type-only')) continue;
      if (
        !providerCheck &&
        (isBuiltin((edge.protocol ?? '') + edge.module) ||
          serverImport.test(edge.module) ||
          serverRoot(target) ||
          target.endsWith('/server.ts'))
      )
        report('client-server', root, path.join(' → '));
      if (graph.has(target) && !seen.has(target)) {
        seen.add(target);
        queue.push(path);
      }
    }
  }
}

// A computed specifier may leave no edge at all in dependency-cruiser.
function checkImports(file, report) {
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const path = node.arguments[0];
      if (!path || !ts.isStringLiteralLike(path)) {
        const { line } = file.getLineAndCharacterOfPosition(node.getStart(file));
        report('computed-import', file.fileName, 'line ' + (line + 1));
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
}

export function inspectWeb(directory, modules, report) {
  const graph = new Map(modules.map((m) => [m.source, m.dependencies]));
  const files = new Map();
  // Check disk coverage in src, and include production entry points such as next.config.ts.
  const sources = new Set(
    readdirSync(resolve(directory, src), { recursive: true }).map((name) => src + name)
  );
  for (const source of graph.keys()) {
    if (source.startsWith('apps/web/') && !source.startsWith('apps/web/e2e/')) sources.add(source);
  }
  for (const source of sources) {
    if (!sourcePattern.test(source)) continue;
    const file = ts.createSourceFile(
      source,
      readFileSync(resolve(directory, source), 'utf8'),
      ts.ScriptTarget.Latest
    );
    if (!testModule.test(source)) checkImports(file, report);
    if (!source.startsWith(src)) continue;
    if (!graph.has(source)) report('coverage', source);
    if (!knownZone(source)) report('zone', source);
    if (environmentEntry.test(source.slice(src.length))) report('unapproved-entry', source);
    files.set(source, file);
    if (isClient(file)) checkClosure(source, graph, report);
    if (source === providers) {
      if (!isClient(file)) report('provider', source, 'use client');
      checkClosure(source, graph, report, true);
    }
  }
  checkEntries(files, graph, report);
}
