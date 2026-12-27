import { z } from 'zod';

import { paleoLanguageSchema } from './language';

export const paleoMetadataResponseSchema = z.strictObject({
  version: z.string(),
  schemaVersion: z.string(),
  source: z.strictObject({
    name: z.string(),
    url: z.string(),
    attribution: z.string(),
  }),
  license: z.string(),
  paleogeography: z
    .strictObject({
      model: z.string(),
      citation: z.string(),
      license: z.string(),
    })
    .exactOptional(),
  supportedLanguages: z.array(paleoLanguageSchema),
  defaultLanguage: paleoLanguageSchema,
});
export type PaleoMetadataResponse = z.infer<typeof paleoMetadataResponseSchema>;
