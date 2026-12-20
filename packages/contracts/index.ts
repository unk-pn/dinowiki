export type PaleoLanguage = 'en' | 'ru';

export interface LanguageQuery {
  lang?: PaleoLanguage;
}

/** Parameters after decoding the HTTP query string. */
export interface ListGeneraQuery extends LanguageQuery {
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface GenusPathParams {
  /** Exact canonical genus key, such as Aardonyx. */
  name: string;
}

export interface TaxonomyNode {
  /** Key of a node in the evolutionary tree. */
  key: string;
  displayName: string;
}

export interface GenusPeriodSummary {
  epochKeys: string[];
  stageKeys: string[];
  /** Outermost bounds of complete species intervals, in millions of years ago. */
  ageRangeMa: AgeRangeMa | null;
  datedSpeciesCount: number;
  /** Explicit caveats from all species records. An empty list adds no certainty. */
  resolutionKeys: string[];
  speciesStatusKeys: string[];
}

export interface GenusSummary {
  /** Scientific name and canonical key for URLs. */
  genus: string;
  displayName: string;
  diet: string | null;
  /** Number of species records, regardless of taxonomic status. */
  speciesCount: number;
  period: GenusPeriodSummary;
  classification: {
    parent: TaxonomyNode;
  };
}

export interface ListGeneraResponse {
  items: GenusSummary[];
  page: number;
  pageSize: number;
  /** Matching genera before pagination. */
  total: number;
}

export interface GenusDetail extends GenusSummary {
  description: string;
  etymology: string | null;
  locomotion: string | null;
  classification: GenusClassification;
  species: GenusSpecies[];
  references: GenusReference[];
}

export interface GenusClassification {
  parent: TaxonomyNode;
  /** Ancestors in source order, from the root to the parent clade. */
  path: TaxonomyNode[];
  placement: string | null;
  disputeSummary: string | null;
}

export interface GenusSpecies {
  /** Scientific binomial, the key of a species within its genus. */
  name: string;
  status: string;
  period: SpeciesPeriod;
  lengthM: NumericRange | null;
  massKg: NumericRange | null;
  location: FindLocation | null;
}

export interface NumericRange {
  min: number;
  max: number;
}

export interface AgeRangeMa {
  /** Older bound, in millions of years ago. */
  fromMa: number;
  /** Younger bound, in millions of years ago. */
  toMa: number;
}

export interface SpeciesPeriod {
  epochKeys: string[];
  stageKeys: string[];
  fromMa: number | null;
  toMa: number | null;
  resolution: string | null;
}

export interface FindLocation {
  countryCode: string | null;
  regionCode: string | null;
  regionName: string | null;
  locality: string | null;
  group: string | null;
  formation: string | null;
  notes: string | null;
}

export interface GenusReference {
  id: string;
  title: string | null;
  authors: string | null;
  year: number | null;
  journal: string | null;
  book: string | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  doi: string | null;
  isbn: string | null;
  url: string | null;
}

export interface PaleoMetadataResponse {
  version: string;
  schemaVersion: string;
  source: {
    name: string;
    url: string;
    attribution: string;
  };
  license: string;
  paleogeography?: {
    model: string;
    citation: string;
    license: string;
  };
  supportedLanguages: PaleoLanguage[];
  defaultLanguage: PaleoLanguage;
}

export type VocabularyGroup = Partial<Record<string, string>>;

export interface VocabularyResponse {
  [group: string]: VocabularyGroup | undefined;
  diet: VocabularyGroup;
  locomotion: VocabularyGroup;
  speciesStatus: VocabularyGroup;
  epochs: VocabularyGroup;
  stages: VocabularyGroup;
  periodResolution: VocabularyGroup;
  placement: VocabularyGroup;
}

export type PaleoErrorCode = 'bad_request' | 'not_found' | 'internal_error';

export interface PaleoErrorResponse {
  error: {
    code: PaleoErrorCode;
    message: string;
  };
}
