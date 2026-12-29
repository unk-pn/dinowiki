import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';

import {
  assertSpecies,
  readGenera,
  variantWidths,
  verifyVariant,
} from '../testing/illustration-tools';
import { getGenusImagery, getSpeciesImagery } from './genus-imagery';
import { illustrationFilename } from './illustration-files';
import { genusImagery, speciesImagery } from './illustrations';

const sha256Pattern = /^[a-f0-9]{64}$/;

test('rejects missing and inherited illustration keys', () => {
  for (const key of ['UnknownGenus', 'constructor', 'toString', '__proto__']) {
    assert.equal(getGenusImagery(key), undefined);
  }
});

test('the published illustration registry matches canonical genera and local variants', async () => {
  const genera = await readGenera();
  const ids = new Set<string>();
  const files = new Set(await readdir(new URL('../../../public/genera/', import.meta.url)));

  assert.ok(Object.keys(genusImagery).length > 0);
  for (const key of [...Object.keys(genusImagery), ...Object.keys(speciesImagery)]) {
    const [genus] = key.split(' ');
    assert.ok(genus);
    const work = Object.hasOwn(speciesImagery, key)
      ? getSpeciesImagery(genus, key)
      : getGenusImagery(key);
    assert.ok(work);
    assertSpecies(genera, genus, work.species);
    if (key !== genus) {
      assert.equal(work.species, key);
      assert.notEqual(getGenusImagery(genus)?.species, key, 'Duplicate primary illustration');
    }
    assert.ok(!ids.has(work.id));
    ids.add(work.id);
    assert.ok(work.author.trim());
    assert.ok(work.rights.label.trim());
    assert.ok(work.sourceFile.trim());
    assert.match(work.originalSha256, sha256Pattern);
    assert.ok(work.width > 0 && work.height > 0);
    assert.equal(work.variants.length, 3, genus);
    // Keep the two legacy sets until a licensed larger original replaces each one.
    // The editorial audit rejects both for new publication.
    const legacy = work.id === 'acrotholus-41218c1806ad' || work.id === 'abydosaurus-0505ad992a16';
    const widths = legacy ? [160, 320, work.width] : variantWidths(work.width);
    assert.deepEqual(work.variantWidths, widths, genus);
    for (const { src, width } of work.variants) {
      assert.ok(width > 0 && width <= work.width);
      const filename: string = illustrationFilename(work.id, width);
      assert.equal(src, '/genera/' + filename);
      assert.ok(files.delete(filename), src);
      const url = new URL('../../../public' + src, import.meta.url);
      const file = await stat(url);
      assert.ok(file.isFile() && file.size > 0);
      await verifyVariant(await readFile(url), work, width, src);
    }
  }
  assert.deepEqual([...files], [], 'Unregistered files in public/genera');
});

test('species lookup only reuses a primary work for its exact species', () => {
  const primary = getGenusImagery('Spinosaurus');
  assert.ok(primary);
  assert.deepEqual(getSpeciesImagery('Spinosaurus', primary.species), primary);
  assert.equal(getSpeciesImagery('Spinosaurus', 'Spinosaurus unknown'), undefined);
  assert.equal(getSpeciesImagery('Irritator', 'Spinosaurus mirabilis'), undefined);
  assert.equal(getGenusImagery('Spinosaurus mirabilis'), undefined);
});
