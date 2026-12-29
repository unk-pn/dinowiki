import { illustrationFilename, illustrationId } from './illustration-files';
import { genusImagery, rights, speciesImagery } from './illustrations';

export function getGenusImagery(genus: string) {
  return lookup(genus, genusImagery);
}

export function getSpeciesImagery(genus: string, species: string) {
  if (!species.startsWith(genus + ' ')) return;
  const primary = getGenusImagery(genus);
  if (primary?.species === species) return primary;
  const work = lookup(species, speciesImagery);
  return work?.species === species ? work : undefined;
}

function lookup(key: string, registry: typeof genusImagery) {
  if (!Object.hasOwn(registry, key)) return;
  const entry = registry[key];
  if (entry === undefined) return;
  const id = illustrationId(key, entry.originalSha256);
  const [first, ...rest] = entry.variantWidths;
  function variant(width: number) {
    return { width, src: '/genera/' + illustrationFilename(id, width) };
  }
  const variants = [variant(first), ...rest.map(variant)] satisfies [unknown, ...unknown[]];
  return {
    ...entry,
    id,
    source: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(entry.sourceFile),
    rights: rights[entry.rights],
    variants,
  };
}

export type GenusImagery = NonNullable<ReturnType<typeof getGenusImagery>>;
