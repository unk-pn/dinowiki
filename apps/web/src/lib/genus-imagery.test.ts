import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { genusImagery, getGenusImagery } from './genus-imagery';

test('the published illustration registry matches canonical genera and local variants', async () => {
  const snapshot = JSON.parse(
    await readFile(
      new URL('../../../api/data/raw/open-paleo.json', import.meta.url),
      'utf8'
    )
  );
  const ids = new Set<string>();

  for (const genus of Object.keys(genusImagery)) {
    const work = getGenusImagery(genus);
    assert.ok(work);
    assert.ok(Object.hasOwn(snapshot.genera, genus));
    assert.ok(
      snapshot.genera[genus].species.some(
        ({ name }: { name: string }) => name === work.species
      )
    );
    assert.ok(!ids.has(work.id));
    ids.add(work.id);
    assert.ok(work.author.trim());
    assert.ok(work.rights.label.trim());
    assert.ok(work.sourceFile.trim());
    assert.match(work.originalSha256, /^[a-f0-9]{64}$/);
    assert.ok(work.width > 0 && work.height > 0);
    assert.ok(work.variants.length >= 2);
    for (const { src, width } of work.variants) {
      assert.ok(width > 0 && width <= work.width);
      const file = await stat(new URL('../../public' + src, import.meta.url));
      assert.ok(file.isFile() && file.size > 0);
    }
  }
});
