import type { PaleoLanguage } from './language';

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

export interface SectionPathParams {
  id: string;
}
