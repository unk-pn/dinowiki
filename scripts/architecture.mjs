import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

import { verifyBoundaries } from './architecture-fixtures.mjs';
import { findViolation, workspaceRoots } from './architecture-rules.mjs';

const typescriptFilePattern = /\.tsx?$/;

function readGraph(directory) {
  const output = execFileSync(
    resolve('node_modules/.bin/depcruise'),
    [
      '-c',
      resolve('dependency-cruiser.config.mjs'),
      '-T',
      'json',
      ...workspaceRoots,
    ],
    { cwd: directory, encoding: 'utf8', maxBuffer: 16_000_000 }
  );
  return JSON.parse(output);
}

function inspectGraph(directory) {
  const { modules, summary } = readGraph(directory);
  const violations = summary.violations.map(({ rule, from, to }) => ({
    rule: rule.name,
    source: from,
    target: to,
  }));
  for (const root of workspaceRoots) {
    const sources = modules.filter(({ source }) =>
      source.startsWith(root + '/')
    );
    assert(
      sources.some(({ source }) => typescriptFilePattern.test(source)),
      root + ' missing'
    );
    for (const { source, dependencies } of sources) {
      for (const dependency of dependencies) {
        const rule = findViolation(source, dependency);
        if (rule)
          violations.push({ rule, source, target: dependency.resolved });
      }
    }
  }
  console.log(
    directory === process.cwd() ? 'project' : 'fixtures',
    modules.length,
    'modules'
  );
  return violations;
}

verifyBoundaries(inspectGraph);
const violations = inspectGraph(process.cwd());
for (const { rule, source, target } of violations)
  console.error(rule, source, '→', target);
if (violations.length) process.exitCode = 1;
