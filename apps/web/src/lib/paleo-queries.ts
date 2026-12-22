import type { ListGeneraQuery, PaleoLanguage } from '@dinowiki/contracts';
import { queryOptions } from '@tanstack/react-query';
import { paleoApi } from './paleo-api';

type CatalogParams = Omit<ListGeneraQuery, 'lang'>;

export const paleoKeys = {
  genera: (lang: PaleoLanguage, params: CatalogParams = {}) =>
    ['paleo', 'genera', { ...params, lang }] as const,
  genus: (name: string, lang: PaleoLanguage) =>
    ['paleo', 'genus', name, lang] as const,
  metadata: (lang: PaleoLanguage) => ['paleo', 'metadata', lang] as const,
  vocabulary: (lang: PaleoLanguage) => ['paleo', 'vocabulary', lang] as const,
};

export const paleoQueries = {
  genera(lang: PaleoLanguage, params?: CatalogParams) {
    return queryOptions({
      queryKey: paleoKeys.genera(lang, params),
      queryFn: ({ queryKey: [, , query], signal }) =>
        paleoApi.listGenera(query, signal),
    });
  },
  genus(name: string, lang: PaleoLanguage) {
    return queryOptions({
      queryKey: paleoKeys.genus(name, lang),
      queryFn: ({ signal }) => paleoApi.getGenus(name, lang, signal),
    });
  },
  metadata(lang: PaleoLanguage) {
    return queryOptions({
      queryKey: paleoKeys.metadata(lang),
      queryFn: ({ signal }) => paleoApi.getMetadata(lang, signal),
    });
  },
  vocabulary(lang: PaleoLanguage) {
    return queryOptions({
      queryKey: paleoKeys.vocabulary(lang),
      queryFn: ({ signal }) => paleoApi.getVocabulary(lang, signal),
    });
  },
};
