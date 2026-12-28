import type { Reference } from '@open-paleo/types';

import type { CladeResponse, StratigraphyResponse } from '@dinowiki/contracts';

import type { LocalizedEntity } from './localization';
import type { DeepReadonly } from './snapshot';

function toReference(ref: DeepReadonly<Reference>): StratigraphyResponse['references'][number] {
  // Bibliographic fields occur in different orders across the snapshot.
  // Keep the original order for stable serialized bodies and ETags.
  const result: StratigraphyResponse['references'][number] = { id: ref.id };
  for (const key of Object.keys(ref)) {
    switch (key) {
      case 'also_cited_as':
        if (ref.also_cited_as) {
          result.also_cited_as = ref.also_cited_as.map(({ author, title, year }) => ({
            ...(author !== undefined && { author }),
            ...(title !== undefined && { title }),
            ...(year !== undefined && { year }),
          }));
        }
        break;
      case 'year':
        if (ref.year !== undefined) result.year = ref.year;
        break;
      case 'authors':
      case 'title':
      case 'journal':
      case 'book':
      case 'series':
      case 'thesis':
      case 'school':
      case 'publisher':
      case 'volume':
      case 'issue':
      case 'pages':
      case 'article_number':
      case 'doi':
      case 'isbn':
      case 'url':
      case 'notes':
        if (ref[key] !== undefined) result[key] = ref[key];
        break;
    }
  }
  return result;
}

export function toClade(clade: LocalizedEntity<'clades'>): CladeResponse {
  return {
    rank: clade.rank,
    ...(clade.dispute && { dispute: { summary: clade.dispute.summary } }),
    taxonomy: [...clade.taxonomy],
    ...(clade.type_genus !== undefined && { type_genus: clade.type_genus }),
    ...(clade.identifiers && {
      identifiers: clade.identifiers.map(({ source, id }) => ({
        ...(source !== undefined && { source }),
        ...(id !== undefined && { id }),
      })),
    }),
    ...(clade.described !== undefined && { described: clade.described }),
    ...(clade.authors !== undefined && { authors: clade.authors }),
    ...(clade.erected_in !== undefined && { erected_in: clade.erected_in }),
    ...(clade.described_in !== undefined && { described_in: clade.described_in }),
    ...(clade.diagnostic_features && { diagnostic_features: [...clade.diagnostic_features] }),
    ...(clade.synonyms && {
      synonyms: clade.synonyms.map(({ name, type, reason }) => ({
        name,
        type,
        ...(reason !== undefined && { reason }),
      })),
    }),
    ...(clade.references && { references: clade.references.map(toReference) }),
    description: clade.description,
    displayName: clade.displayName,
  };
}

export function toStratigraphy(unit: LocalizedEntity<'stratigraphy'>): StratigraphyResponse {
  const { name, stage, from_ma, to_ma } = unit.period;
  return {
    ...(unit.rank !== undefined && { rank: unit.rank }),
    ...(unit.informal !== undefined && { informal: unit.informal }),
    ...(unit.parent !== undefined && { parent: unit.parent }),
    ...(unit.variants && { variants: [...unit.variants] }),
    ...(unit.lithology !== undefined && { lithology: unit.lithology }),
    description: unit.description,
    period: {
      ...(name && { name: [...name] }),
      ...(stage && { stage: [...stage] }),
      ...(from_ma !== undefined && { from_ma }),
      ...(to_ma !== undefined && { to_ma }),
    },
    ...(unit.dispute && { dispute: { summary: unit.dispute.summary } }),
    references: unit.references.map(toReference),
    displayName: unit.displayName,
  };
}
