export const paleoLanguages = ['en', 'ru'] as const;
export const defaultPaleoLanguage = 'en' satisfies (typeof paleoLanguages)[number];
export const paleoErrorCodes = ['bad_request', 'not_found', 'internal_error'] as const;
