import { mkdir, open, readFile, unlink } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import sharp from 'sharp';

import { getGenusImagery } from '../src/shared/lib/genus-imagery';
import { illustrationFilename, illustrationId } from '../src/shared/lib/illustration-files';
import {
  assertSpecies,
  originalSha256,
  readGenera,
  variantWidths,
  verifyVariant,
} from '../src/shared/testing/illustration-tools';

const usage =
  'bun run generate:illustration <Genus|"Genus species"> <original> [--species "Genus species"] [--out-dir <directory>]';
const defaultDirectory = fileURLToPath(new URL('../public/genera/', import.meta.url));

interface Variant {
  filename: string;
  bytes: Buffer;
}

async function saveVariants(directory: string, variants: Variant[]) {
  await mkdir(directory, { recursive: true });
  const created: string[] = [];
  try {
    for (const { filename, bytes } of variants) {
      const path = join(directory, filename);
      try {
        const file = await open(path, 'wx');
        created.push(path);
        try {
          await file.writeFile(bytes);
        } finally {
          await file.close();
        }
      } catch (error) {
        if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error;
        if (!(await readFile(path)).equals(bytes)) throw new Error('Refusing to overwrite ' + path);
      }
    }
  } catch (error) {
    await Promise.all(created.map((path) => unlink(path)));
    throw error;
  }
}

async function main() {
  const { positionals, values } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      species: { type: 'string' },
      'out-dir': { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  const [key, input] = positionals;
  if (!key || !input || positionals.length !== 2) throw new Error(usage);
  const [genus] = key.split(' ');
  const genera = await readGenera();
  if (!genus || !Object.hasOwn(genera, genus)) throw new Error('Unknown genus: ' + key);
  if (key !== genus && values.species !== undefined) throw new Error(usage);
  const species = key === genus ? values.species : key;
  if (species !== undefined) {
    assertSpecies(genera, genus, species);
    if (getGenusImagery(genus)?.species === species)
      throw new Error('The primary genus illustration already represents ' + species);
  }

  const original = await readFile(input);
  const { width, height, pages, orientation, format } = await sharp(original).metadata();
  if (!['png', 'jpeg', 'webp', 'tiff', 'heif'].includes(format) || (pages ?? 1) !== 1)
    throw new Error('Expected a single still raster image');
  if (orientation && orientation !== 1)
    throw new Error('Original requires EXIF rotation or reflection');
  const hash = originalSha256(original);
  const id = illustrationId(species ?? genus, hash);
  const widths = variantWidths(width);
  const variants: Variant[] = [];
  for (const target of widths) {
    const filename = illustrationFilename(id, target);
    const bytes = await sharp(original)
      .resize({ width: target, withoutEnlargement: true })
      .webp({ quality: 87 })
      .toBuffer();
    await verifyVariant(bytes, { width, height }, target, filename);
    variants.push({ filename, bytes });
  }
  await saveVariants(values['out-dir'] ?? defaultDirectory, variants);
  console.log(
    JSON.stringify(
      {
        genus,
        ...(species && { registry: 'speciesImagery', key: species }),
        entry: {
          ...(species && { species }),
          sourceFile: basename(input),
          originalSha256: hash,
          width,
          height,
          variantWidths: widths,
        },
        files: variants.map(({ filename }) => filename),
      },
      null,
      2
    )
  );
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
