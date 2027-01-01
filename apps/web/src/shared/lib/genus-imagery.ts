import { genusImagery, rights, speciesImagery } from './illustrations';

export const illustratedGenera = Object.freeze(Object.keys(genusImagery).sort());

export function getSpeciesImagery(genus: string, name: string) {
  const main = getGenusImagery(genus);
  return main?.species === name ? main : lookup(name, speciesImagery);
}
export function getGenusImagery(genus: string) {
  return lookup(genus, genusImagery);
}
function lookup(genus: string, registry: typeof genusImagery) {
  if (!Object.hasOwn(registry, genus)) return;
  const entry = registry[genus];
  if (entry === undefined) return;
  const id = genus.toLowerCase().replaceAll(' ', '-') + '-' + entry.originalSha256.slice(0, 12);
  const [first, ...rest] = entry.variantWidths;
  function variant(width: number) {
    return { width, src: `/genera/${id}-${width}.webp` };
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
