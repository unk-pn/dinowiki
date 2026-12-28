import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

import { getGenusImagery } from './genus-imagery';
import { genusImagery } from './illustrations';

const sha256Pattern = /^[a-f0-9]{64}$/;

test('rejects missing and inherited illustration keys', () => {
  for (const key of ['UnknownGenus', 'constructor', 'toString', '__proto__']) {
    assert.equal(getGenusImagery(key), undefined);
  }
});

test('the published illustration registry matches canonical genera and local variants', async () => {
  const snapshot: unknown = JSON.parse(
    await readFile(new URL('../../../../api/data/raw/open-paleo.json', import.meta.url), 'utf8')
  );
  assert.ok(snapshot && typeof snapshot === 'object' && 'genera' in snapshot);
  const genera = snapshot.genera;
  assert.ok(genera && typeof genera === 'object');
  const ids = new Set<string>();

  assert.ok(Object.keys(genusImagery).length > 0);
  for (const genus of Object.keys(genusImagery)) {
    const work = getGenusImagery(genus);
    assert.ok(work);
    const entry: unknown = Object.getOwnPropertyDescriptor(genera, genus)?.value;
    assert.ok(
      entry && typeof entry === 'object' && 'species' in entry && Array.isArray(entry.species),
      genus
    );
    assert.ok(
      entry.species.some(
        (item: unknown) =>
          item && typeof item === 'object' && 'name' in item && item.name === work.species
      ),
      genus
    );
    assert.ok(!ids.has(work.id));
    ids.add(work.id);
    assert.ok(work.author.trim());
    assert.ok(work.rights.label.trim());
    assert.ok(work.sourceFile.trim());
    assert.match(work.originalSha256, sha256Pattern);
    assert.ok(work.width > 0 && work.height > 0);
    assert.ok(work.variants.length >= 2);
    for (const { src, width } of work.variants) {
      assert.ok(width > 0 && width <= work.width);
      const file = await stat(new URL('../../../public' + src, import.meta.url));
      assert.ok(file.isFile() && file.size > 0);
    }
  }
});
