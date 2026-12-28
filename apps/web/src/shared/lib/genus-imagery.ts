import { genusImagery, rights } from './illustrations';

export function getGenusImagery(genus: string) {
  if (!Object.hasOwn(genusImagery, genus)) return;
  const entry = genusImagery[genus];
  if (entry === undefined) return;
  const id = genus.toLowerCase() + '-' + entry.originalSha256.slice(0, 12);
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
