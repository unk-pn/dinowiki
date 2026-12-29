import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import sharp from 'sharp';

export function originalSha256(bytes: Buffer) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function variantWidths(width: number) {
  if (width <= 640) throw new Error('Choose an original wider than 640 px');
  return [320, 640, Math.min(1280, width)];
}

export async function readGenera() {
  const snapshot: unknown = JSON.parse(
    await readFile(new URL('../../../../api/data/raw/open-paleo.json', import.meta.url), 'utf8')
  );
  assert.ok(snapshot && typeof snapshot === 'object' && 'genera' in snapshot);
  const genera = snapshot.genera;
  assert.ok(genera && typeof genera === 'object');
  return genera;
}

export function assertSpecies(genera: object, genus: string, species: string) {
  const entry: unknown = Object.getOwnPropertyDescriptor(genera, genus)?.value;
  assert.ok(
    entry && typeof entry === 'object' && 'species' in entry && Array.isArray(entry.species),
    'Unknown genus: ' + genus
  );
  assert.ok(
    entry.species.some(
      (item: unknown) => item && typeof item === 'object' && 'name' in item && item.name === species
    ),
    'Unknown species: ' + species
  );
}

interface Dimensions {
  width: number;
  height: number;
}

export async function verifyVariant(
  bytes: Buffer,
  original: Dimensions,
  width: number,
  filename: string
) {
  const image = sharp(bytes);
  const metadata = await image.metadata();
  assert.equal(metadata.format, 'webp', filename);
  assert.equal(metadata.pages ?? 1, 1, filename);
  const { info } = await image.raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.width, width, filename);
  const height = (width * original.height) / original.width;
  assert.ok(info.height === Math.floor(height) || info.height === Math.ceil(height), filename);
}
