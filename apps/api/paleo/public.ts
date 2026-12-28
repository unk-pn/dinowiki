import type { Location } from '@open-paleo/types';

import type {
  FindLocation,
  GenusDetail,
  GenusPeriodSummary,
  GenusSummary,
  TaxonomyNode,
  VocabularyResponse,
} from '@dinowiki/contracts';

import type { LocalizedEntity } from './localization';
import type { DeepReadonly } from './snapshot';

type LocalizedGenus = LocalizedEntity<'genera'>;

function summarizePeriod(species: LocalizedGenus['species']): GenusPeriodSummary {
  const epochKeys = new Set<string>();
  const stageKeys = new Set<string>();
  const resolutionKeys = new Set<string>();
  const speciesStatusKeys = new Set<string>();
  let ageRangeMa: GenusPeriodSummary['ageRangeMa'] = null;
  let datedSpeciesCount = 0;

  for (const { period, status } of species) {
    speciesStatusKeys.add(status);
    for (const key of period.name ?? []) epochKeys.add(key);
    for (const key of period.stage ?? []) stageKeys.add(key);
    if (period.resolution !== undefined) resolutionKeys.add(period.resolution);

    const { from_ma: fromMa, to_ma: toMa } = period;
    if (fromMa === undefined || toMa === undefined || fromMa < toMa) continue;
    datedSpeciesCount++;
    ageRangeMa = ageRangeMa
      ? {
          fromMa: Math.max(ageRangeMa.fromMa, fromMa),
          toMa: Math.min(ageRangeMa.toMa, toMa),
        }
      : { fromMa, toMa };
  }

  return {
    epochKeys: [...epochKeys],
    stageKeys: [...stageKeys],
    ageRangeMa,
    datedSpeciesCount,
    resolutionKeys: [...resolutionKeys],
    speciesStatusKeys: [...speciesStatusKeys],
  };
}

export function toGenusSummary(
  key: string,
  genus: LocalizedGenus,
  getNode: (key: string) => TaxonomyNode
): GenusSummary {
  return {
    genus: key,
    displayName: genus.displayName,
    diet: genus.diet ?? null,
    speciesCount: genus.species.length,
    period: summarizePeriod(genus.species),
    classification: { parent: getNode(genus.parent) },
  };
}

function toFindLocation(
  location: DeepReadonly<Location> | undefined,
  regions: VocabularyResponse['regions']
): FindLocation | null {
  if (!location) return null;

  const regionCode = location.region_code ?? null;
  const regionLabel =
    regionCode && regions && Object.hasOwn(regions, regionCode) ? regions[regionCode] : undefined;
  const result = {
    countryCode: location.country ?? null,
    regionCode,
    regionName: regionLabel ?? location.region ?? null,
    locality: location.locality ?? null,
    group: location.group ?? null,
    formation: location.formation ?? null,
    notes: location.notes ?? null,
  };
  return Object.values(result).some((value) => value !== null) ? result : null;
}

export function toGenusDetail(
  summary: GenusSummary,
  genus: LocalizedGenus,
  getNode: (key: string) => TaxonomyNode,
  vocabulary: VocabularyResponse
): GenusDetail {
  return {
    ...summary,
    description: genus.description,
    etymology: genus.etymology ?? null,
    locomotion: genus.locomotion ?? null,
    classification: {
      ...summary.classification,
      path: genus.taxonomy.map(getNode),
      placement: genus.placement ?? null,
      disputeSummary: genus.dispute?.summary ?? null,
    },
    species: genus.species.map((species) => ({
      name: species.name,
      status: species.status,
      period: {
        epochKeys: [...(species.period.name ?? [])],
        stageKeys: [...(species.period.stage ?? [])],
        fromMa: species.period.from_ma ?? null,
        toMa: species.period.to_ma ?? null,
        resolution: species.period.resolution ?? null,
      },
      lengthM: species.size?.length_m
        ? { min: species.size.length_m.min, max: species.size.length_m.max }
        : null,
      massKg: species.size?.weight_kg
        ? { min: species.size.weight_kg.min, max: species.size.weight_kg.max }
        : null,
      location: toFindLocation(species.location, vocabulary.regions),
    })),
    references: (genus.references ?? []).map((reference) => ({
      id: reference.id,
      title: reference.title ?? null,
      authors: reference.authors ?? null,
      year: reference.year ?? null,
      journal: reference.journal ?? null,
      book: reference.book ?? null,
      volume: reference.volume ?? null,
      issue: reference.issue ?? null,
      pages: reference.pages ?? null,
      doi: reference.doi ?? null,
      isbn: reference.isbn ?? null,
      url: reference.url ?? null,
    })),
  };
}
