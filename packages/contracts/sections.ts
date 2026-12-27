import { z } from 'zod';

const optionalText = z.string().exactOptional();
const optionalNumber = z.number().exactOptional();
const optionalNames = z.array(z.string()).exactOptional();
const dispute = z.strictObject({ summary: z.string() }).exactOptional();
const citedForm = z.strictObject({
  author: optionalText,
  title: optionalText,
  year: optionalNumber,
});
const references = z.array(
  z.strictObject({
    id: z.string(),
    authors: optionalText,
    year: optionalNumber,
    also_cited_as: z.array(citedForm).exactOptional(),
    title: optionalText,
    journal: optionalText,
    book: optionalText,
    series: optionalText,
    thesis: optionalText,
    school: optionalText,
    publisher: optionalText,
    volume: optionalText,
    issue: optionalText,
    pages: optionalText,
    article_number: optionalText,
    doi: optionalText,
    isbn: optionalText,
    url: optionalText,
    notes: optionalText,
  })
);

export const cladeResponseSchema = z.strictObject({
  rank: z.string(),
  dispute,
  taxonomy: z.array(z.string()),
  type_genus: optionalText,
  identifiers: z.array(z.strictObject({ source: optionalText, id: optionalText })).exactOptional(),
  described: optionalNumber,
  authors: optionalText,
  erected_in: optionalText,
  described_in: optionalText,
  diagnostic_features: optionalNames,
  synonyms: z
    .array(z.strictObject({ name: z.string(), type: z.string(), reason: optionalText }))
    .exactOptional(),
  references: references.exactOptional(),
  description: z.string(),
  displayName: z.string(),
});
export type CladeResponse = z.infer<typeof cladeResponseSchema>;

export const stratigraphyResponseSchema = z.strictObject({
  rank: optionalText,
  informal: z.boolean().exactOptional(),
  parent: optionalText,
  variants: optionalNames,
  lithology: optionalText,
  description: z.string(),
  period: z.strictObject({
    name: optionalNames,
    stage: optionalNames,
    from_ma: optionalNumber,
    to_ma: optionalNumber,
  }),
  dispute,
  references,
  displayName: z.string(),
});
export type StratigraphyResponse = z.infer<typeof stratigraphyResponseSchema>;
