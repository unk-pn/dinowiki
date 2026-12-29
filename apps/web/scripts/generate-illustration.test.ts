import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const cli = fileURLToPath(new URL('./generate-illustration.ts', import.meta.url));

async function withOriginal(width: number, run: (input: string, output: string) => Promise<void>) {
  const directory = await mkdtemp(join(tmpdir(), 'dinowiki-illustration-'));
  try {
    const input = join(directory, 'Life restoration.png');
    await sharp({
      create: { width, height: 333, channels: 4, background: { r: 65, g: 88, b: 33, alpha: 0.5 } },
    })
      .png()
      .toFile(input);
    await run(input, join(directory, 'variants'));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function generate(input: string, output: string, key = 'Aardonyx', ...options: string[]) {
  return spawnSync(process.execPath, [cli, key, input, '--out-dir', output, ...options], {
    encoding: 'utf8',
  });
}

test('prints registry metadata and preserves the original, proportions and alpha', async () => {
  await withOriginal(1015, async (input, output) => {
    const original = await readFile(input);
    const hash = createHash('sha256').update(original).digest('hex');
    const widths = [320, 640, 1015];
    const files = widths.map((width) => 'aardonyx-' + hash.slice(0, 12) + '-' + width + '.webp');
    const result = generate(input, output);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), {
      genus: 'Aardonyx',
      entry: {
        sourceFile: 'Life restoration.png',
        originalSha256: hash,
        width: 1015,
        height: 333,
        variantWidths: widths,
      },
      files,
    });
    assert.deepEqual(await readFile(input), original);
    assert.deepEqual((await readdir(output)).sort(), [...files].sort());
    for (const [index, filename] of files.entries()) {
      const image = sharp(join(output, filename));
      const metadata = await image.metadata();
      assert.equal(metadata.format, 'webp');
      assert.equal(metadata.width, widths[index]);
      assert.equal(metadata.height, Math.round((metadata.width * 333) / 1015));
      assert.equal((await image.stats()).isOpaque, false);
    }
  });
});

test('caps the large variant, leaves matching files untouched and rolls back on conflict', async () => {
  await withOriginal(1600, async (input, output) => {
    const first = generate(input, output);
    assert.equal(first.status, 0, first.stderr);
    const files = await readdir(output);
    const largest = files.find((file) => file.endsWith('-1280.webp'));
    assert.ok(largest);
    const path = join(output, largest);
    const before = await stat(path);
    const second = generate(input, output);
    assert.equal(second.status, 0, second.stderr);
    assert.equal(second.stdout, first.stdout);
    assert.equal((await stat(path)).mtimeMs, before.mtimeMs);

    for (const file of files) if (file !== largest) await rm(join(output, file));
    await writeFile(path, 'existing file');
    const conflict = generate(input, output);
    assert.notEqual(conflict.status, 0);
    assert.equal(conflict.stdout, '');
    assert.deepEqual(await readdir(output), [largest]);
    assert.equal(await readFile(path, 'utf8'), 'existing file');
  });
});

test('rejects undersized, invalid and unknown inputs without publishing files', async () => {
  await withOriginal(640, async (input, output) => {
    const small = generate(input, output);
    assert.notEqual(small.status, 0);
    assert.ok(small.stderr.includes('640'));
    const unknown = generate(input, output, 'aardonyx');
    assert.notEqual(unknown.status, 0);
    assert.ok(unknown.stderr.includes('Unknown genus'));
    await writeFile(input, 'not an image');
    const invalid = generate(input, output);
    assert.notEqual(invalid.status, 0);
    assert.equal(invalid.stdout, '');
    await assert.rejects(stat(output), { code: 'ENOENT' });
  });
});

test('generates a separate binomial set without replacing genus files', async () => {
  await withOriginal(1015, async (input, output) => {
    const species = 'Spinosaurus mirabilis';
    const hash = createHash('sha256')
      .update(await readFile(input))
      .digest('hex');
    const widths = [320, 640, 1015];
    const files = widths.map(
      (width) => 'spinosaurus-mirabilis-' + hash.slice(0, 12) + '-' + width + '.webp'
    );
    const primary = generate(input, output, 'Spinosaurus');
    assert.equal(primary.status, 0, primary.stderr);
    const previous = await readdir(output);
    const result = generate(input, output, species);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), {
      genus: 'Spinosaurus',
      registry: 'speciesImagery',
      key: species,
      entry: {
        species,
        sourceFile: 'Life restoration.png',
        originalSha256: hash,
        width: 1015,
        height: 333,
        variantWidths: widths,
      },
      files,
    });
    const explicit = generate(input, output, 'Spinosaurus', '--species', species);
    assert.equal(explicit.status, 0, explicit.stderr);
    assert.equal(explicit.stdout, result.stdout);
    assert.deepEqual((await readdir(output)).sort(), [...previous, ...files].sort());
  });
});

test('rejects unknown species, genus mismatches and duplicate primary illustrations', async () => {
  await withOriginal(1015, async (input, output) => {
    for (const result of [
      generate(input, output, 'Spinosaurus unknown'),
      generate(input, output, 'Spinosaurus Mirabilis'),
      generate(input, output, 'Spinosaurus', '--species', 'Irritator challengeri'),
      generate(input, output, 'Spinosaurus aegyptiacus'),
      generate(input, output, 'Spinosaurus mirabilis', '--species', 'Spinosaurus mirabilis'),
    ]) {
      assert.notEqual(result.status, 0);
      assert.equal(result.stdout, '');
      assert.ok(result.stderr);
    }
    await assert.rejects(stat(output), { code: 'ENOENT' });
  });
});
