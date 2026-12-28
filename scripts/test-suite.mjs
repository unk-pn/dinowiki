import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const suite = process.argv[2];
const tests = /\.test\.tsx?$/;
const components = /\.test\.tsx$/;
const skipped = /^\s*[1-9]\d* (?:skip|todo)\s*$/m;
const passed = /^\s*[1-9]\d* pass\s*$/m;

function discover(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = directory + '/' + entry.name;
    if (
      entry.name.startsWith('.') ||
      ['node_modules', 'out', 'build', 'dist', 'e2e', 'coverage'].includes(entry.name)
    )
      return [];
    if (entry.isDirectory()) return discover(path);
    return tests.test(path) && components.test(path) === (suite === 'components') ? [path] : [];
  });
}
if (!['unit', 'components'].includes(suite)) throw new Error('Unknown test suite');
const files = ['./apps', './packages'].flatMap(discover).sort();
if (!files.length) throw new Error('No tests discovered in ' + suite);
const result = spawnSync('bun', ['test', ...files], {
  encoding: 'utf8',
  env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
});
if (result.error) throw result.error;
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
if (result.status !== 0) process.exit(result.status ?? 1);
const output = result.stderr + result.stdout;
if (skipped.test(output)) throw new Error('Skipped or pending tests in ' + suite);
if (!passed.test(output)) throw new Error('No tests passed in ' + suite);
