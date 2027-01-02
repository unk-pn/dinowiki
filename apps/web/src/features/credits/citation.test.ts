import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { attribution, citation, version } from './citation';

test('credits cite the published Open Paleo snapshot and its license', async () => {
  const snapshot: unknown = JSON.parse(
    await readFile(new URL('../../../../api/data/raw/open-paleo.json', import.meta.url), 'utf8')
  );
  assert.ok(snapshot && typeof snapshot === 'object' && '_metadata' in snapshot);
  const data = snapshot._metadata;
  assert.ok(
    data &&
      typeof data === 'object' &&
      'attribution' in data &&
      'version' in data &&
      'license' in data
  );
  assert.equal(data.attribution, attribution);
  assert.equal(data.version, version);
  assert.equal(data.license, 'CC-BY-4.0');
  assert.equal(
    citation,
    'Open Paleo contributors. (2026). Open Paleo (Version 2026.12.19.2) [Dataset]. https://github.com/open-paleo/data/tree/2026.12.19.2 · CC BY 4.0: https://creativecommons.org/licenses/by/4.0/'
  );
});
