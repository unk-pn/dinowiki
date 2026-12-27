import { z } from 'zod';

// Zod skips __proto__ when copying records and catchall keys. Reject it before parsing.
const dictionaryInput = z
  .unknown()
  .refine(
    (value) => value === null || typeof value !== 'object' || !Object.hasOwn(value, '__proto__'),
    'Unsupported dictionary key'
  );
const vocabularyGroupSchema = dictionaryInput.pipe(z.record(z.string(), z.string()));

const requiredGroups = {
  diet: vocabularyGroupSchema,
  locomotion: vocabularyGroupSchema,
  speciesStatus: vocabularyGroupSchema,
  epochs: vocabularyGroupSchema,
  stages: vocabularyGroupSchema,
  periodResolution: vocabularyGroupSchema,
  placement: vocabularyGroupSchema,
};
export const vocabularyResponseSchema = dictionaryInput.pipe(
  z.object(requiredGroups).catchall(vocabularyGroupSchema)
);

// Indexed access must reflect absent labels and groups even outside expression positions.
export type VocabularyGroup = Partial<z.infer<typeof vocabularyGroupSchema>>;
export type VocabularyResponse = Record<keyof typeof requiredGroups, VocabularyGroup> & {
  [group: string]: VocabularyGroup | undefined;
};
