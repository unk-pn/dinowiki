import type { GenusReference } from '@dinowiki/contracts';
function httpLink(value: string | null): string | undefined {
  if (!value || !URL.canParse(value)) return;
  const url = new URL(value);
  if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  return undefined;
}

export function formatReference(source: GenusReference) {
  const url =
    httpLink(source.url) ?? (source.doi ? 'https://doi.org/' + encodeURI(source.doi) : undefined);
  const citation = [
    source.authors,
    source.year,
    source.title,
    source.journal,
    source.book,
    source.volume,
    source.issue,
    source.pages,
    source.isbn,
  ]
    .filter((value) => value !== null && value !== '')
    .join(' · ');
  if (!citation && !url) return undefined;
  const subtitle =
    source.title && (source.journal || source.book || source.volume || source.pages)
      ? citation
          .replace(source.title, '')
          .replace(' ·  · ', ' · ')
          .replace(/^ · | · $/g, '')
      : undefined;
  return {
    title: source.title,
    subtitle,
    id: source.id,
    url,
    label: citation || source.doi || url,
  };
}
