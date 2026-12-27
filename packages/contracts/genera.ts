import { z } from 'zod';

const taxonomyNodeSchema = z.strictObject({
  /** Key of a node in the evolutionary tree. */
  key: z.string(),
  displayName: z.string(),
});
export type TaxonomyNode = z.infer<typeof taxonomyNodeSchema>;

const ageRangeMaSchema = z.strictObject({
  /** Older bound, in millions of years ago. */
  fromMa: z.number(),
  /** Younger bound, in millions of years ago. */
  toMa: z.number(),
});
export type AgeRangeMa = z.infer<typeof ageRangeMaSchema>;

const genusPeriodSummarySchema = z.strictObject({
  epochKeys: z.array(z.string()),
  stageKeys: z.array(z.string()),
  /** Outermost bounds of complete species intervals, in millions of years ago. */
  ageRangeMa: ageRangeMaSchema.nullable(),
  datedSpeciesCount: z.int().nonnegative(),
  /** Explicit caveats from all species records. An empty list adds no certainty. */
  resolutionKeys: z.array(z.string()),
  speciesStatusKeys: z.array(z.string()),
});
export type GenusPeriodSummary = z.infer<typeof genusPeriodSummarySchema>;

const genusSummarySchema = z.strictObject({
  /** Scientific name and canonical key for URLs. */
  genus: z.string(),
  displayName: z.string(),
  diet: z.string().nullable(),
  /** Number of species records, regardless of taxonomic status. */
  speciesCount: z.int().nonnegative(),
  period: genusPeriodSummarySchema,
  classification: z.strictObject({ parent: taxonomyNodeSchema }),
});
export type GenusSummary = z.infer<typeof genusSummarySchema>;

export const listGeneraResponseSchema = z.strictObject({
  items: z.array(genusSummarySchema),
  page: z.int().positive(),
  pageSize: z.int().positive().max(100),
  /** Matching genera before pagination. */
  total: z.int().nonnegative(),
});
export type ListGeneraResponse = z.infer<typeof listGeneraResponseSchema>;

const numericRangeSchema = z.strictObject({
  min: z.number(),
  max: z.number(),
});
export type NumericRange = z.infer<typeof numericRangeSchema>;

const speciesPeriodSchema = z.strictObject({
  epochKeys: z.array(z.string()),
  stageKeys: z.array(z.string()),
  fromMa: z.number().nullable(),
  toMa: z.number().nullable(),
  resolution: z.string().nullable(),
});
export type SpeciesPeriod = z.infer<typeof speciesPeriodSchema>;

const findLocationSchema = z.strictObject({
  countryCode: z.string().nullable(),
  regionCode: z.string().nullable(),
  regionName: z.string().nullable(),
  locality: z.string().nullable(),
  group: z.string().nullable(),
  formation: z.string().nullable(),
  notes: z.string().nullable(),
});
export type FindLocation = z.infer<typeof findLocationSchema>;

const genusSpeciesSchema = z.strictObject({
  /** Scientific binomial, the key of a species within its genus. */
  name: z.string(),
  status: z.string(),
  period: speciesPeriodSchema,
  lengthM: numericRangeSchema.nullable(),
  massKg: numericRangeSchema.nullable(),
  location: findLocationSchema.nullable(),
});
export type GenusSpecies = z.infer<typeof genusSpeciesSchema>;

const genusReferenceSchema = z.strictObject({
  id: z.string(),
  title: z.string().nullable(),
  authors: z.string().nullable(),
  year: z.number().nullable(),
  journal: z.string().nullable(),
  book: z.string().nullable(),
  volume: z.string().nullable(),
  issue: z.string().nullable(),
  pages: z.string().nullable(),
  doi: z.string().nullable(),
  isbn: z.string().nullable(),
  url: z.string().nullable(),
});
export type GenusReference = z.infer<typeof genusReferenceSchema>;

const genusClassificationSchema = z.strictObject({
  parent: taxonomyNodeSchema,
  /** Ancestors in source order, from the root to the parent clade. */
  path: z.array(taxonomyNodeSchema),
  placement: z.string().nullable(),
  disputeSummary: z.string().nullable(),
});
export type GenusClassification = z.infer<typeof genusClassificationSchema>;

export const genusDetailSchema = genusSummarySchema.extend({
  description: z.string(),
  etymology: z.string().nullable(),
  locomotion: z.string().nullable(),
  classification: genusClassificationSchema,
  species: z.array(genusSpeciesSchema),
  references: z.array(genusReferenceSchema),
});
export type GenusDetail = z.infer<typeof genusDetailSchema>;
