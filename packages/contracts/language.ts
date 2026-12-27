import { z } from 'zod';

import { paleoLanguages } from './constants';

export const paleoLanguageSchema = z.enum(paleoLanguages);
export type PaleoLanguage = z.infer<typeof paleoLanguageSchema>;
