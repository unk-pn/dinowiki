import { queryOptions } from '@tanstack/react-query';

import type { ListGeneraQuery, PaleoLanguage } from '@dinowiki/contracts';

import { paleoApi } from './paleo-api';

type CatalogParams = Omit<ListGeneraQuery, 'lang'>;

const paleoKeys = {
  genera: (lang: PaleoLanguage, params: CatalogParams = {}) =>
    ['paleo', 'genera', { ...params, lang }] as const,
  genus: (name: string, lang: PaleoLanguage) => ['paleo', 'genus', name, lang] as const,
  metadata: (lang: PaleoLanguage) => ['paleo', 'metadata', lang] as const,
  vocabulary: (lang: PaleoLanguage) => ['paleo', 'vocabulary', lang] as const,
};

export const paleoQueries = {
  periods(lang: PaleoLanguage) {
    return queryOptions({
      queryKey: ['paleo', 'periods', lang],
      queryFn: ({ signal }) => paleoApi.periods(lang, signal),
    });
  },
  taxa(q: string, lang: PaleoLanguage) {
    return queryOptions({
      queryKey: ['paleo', 'taxa', q, lang],
      queryFn: ({ signal }) => paleoApi.taxa({ q, lang }, signal),
    });
  },
  clade(key: string, lang: PaleoLanguage) {
    return queryOptions({
      queryKey: ['paleo', 'clade', key, lang],
      queryFn: ({ signal }) => paleoApi.clade(key, lang, signal),
    });
  },
  context(name: string, lang: PaleoLanguage, stage = '') {
    return queryOptions({
      queryKey: ['paleo', 'context', name, lang, stage],
      queryFn: ({ signal }) => paleoApi.context(name, lang, stage, signal),
    });
  },
  children(key: string, lang: PaleoLanguage, offset = 0) {
    return queryOptions({
      queryKey: ['paleo', 'children', key, lang, offset],
      queryFn: ({ signal }) => paleoApi.children(key, lang, offset, signal),
    });
  },
  genera(lang: PaleoLanguage, params?: CatalogParams) {
    return queryOptions({
      queryKey: paleoKeys.genera(lang, params),
      queryFn: ({ queryKey: [, , query], signal }) => paleoApi.listGenera(query, signal),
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
