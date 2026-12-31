import { z } from 'zod';

import type { PaleoLanguage } from './language';
const node = z.strictObject({
  key: z.string(),
  displayName: z.string(),
  rank: z.string().optional(),
  dispute: z.string().optional(),
  placement: z.literal('incertae sedis').optional(),
  kind: z.enum(['genus', 'clade']),
});
export type BranchNode = z.infer<typeof node>;
export const branchSchema = z.strictObject({
  root: node,
  parent: node.nullable(),
  items: z.array(node),
  total: z.int().nonnegative(),
  next: z.int().positive().nullable(),
});
export type Branch = z.infer<typeof branchSchema>;
const stage = z.strictObject({
  epoch: z.string(),
  shortName: z.string().optional(),
  periodName: z.string().optional(),
  key: z.string(),
  fromMa: z.number(),
  toMa: z.number(),
  examples: z.array(
    z.strictObject({ genus: z.string(), species: z.string(), fromMa: z.number(), toMa: z.number() })
  ),
});
export type Stage = z.infer<typeof stage>;
export const genusContextSchema = z.strictObject({
  introduction: z.string(),
  species: z.array(
    z.strictObject({
      name: z.string(),
      countryName: z.string().nullable(),
      authors: z.string().nullable(),
      described: z.number().nullable(),
      typeSpecies: z.boolean().nullable(),
    })
  ),
  chart: z.string().nullable(),
  stages: z.array(stage),
  branches: z.array(branchSchema),
});
export type GenusContext = z.infer<typeof genusContextSchema>;

export const taxaSchema = z.strictObject({
  genera: z.int().nonnegative(),
  clades: z.int().nonnegative(),
  items: z.array(node.extend({ path: z.array(z.string()).min(1) })).max(10),
});
export type TaxaResponse = z.infer<typeof taxaSchema>;
export interface TaxaQuery {
  lang: PaleoLanguage;
  q: string;
}
