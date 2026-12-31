import { type ErrorRequestHandler, type Response, Router } from 'express';

import {
  type CladeResponse,
  defaultPaleoLanguage as defaultLanguage,
  type GenusDetail,
  type GenusPathParams,
  type GenusSummary,
  type LanguageQuery,
  type ListGeneraQuery,
  type ListGeneraResponse,
  type PaleoErrorCode,
  type PaleoErrorResponse,
  type PaleoLanguage,
  paleoLanguages as supportedLanguages,
  type PaleoMetadataResponse,
  type SectionPathParams,
  type StratigraphyResponse,
  type TaxonomyNode,
  type VocabularyResponse,
} from '@dinowiki/contracts';

import { rankLabels } from '../data/locales/ru/atlas';
import { createBranches, genusContext } from './context';
import type { loadPaleo } from './load';
import { isRecord } from './localization';
import { projectPeriods } from './periods';
import { toGenusDetail, toGenusSummary } from './public';
import { toClade, toStratigraphy } from './public-sections';
import { createTaxaSearch } from './taxa';

type Paleo = Awaited<ReturnType<typeof loadPaleo>>;

function sendError(
  res: Response<PaleoErrorResponse>,
  status: 400 | 404 | 500,
  code: PaleoErrorCode,
  message: string
) {
  res.status(status).json({ error: { code, message } });
}

const handleError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = isRecord(error) ? (error.status ?? error.statusCode) : undefined;
  if (status === 400) {
    sendError(res, 400, 'bad_request', 'Invalid Open Paleo request');
  } else if (status === 404) {
    sendError(res, 404, 'not_found', 'Open Paleo resource not found');
  } else {
    console.error('Open Paleo request failed', error);
    sendError(res, 500, 'internal_error', 'Internal server error');
  }
};

function readLanguage(value: unknown): Required<LanguageQuery> | undefined {
  if (value === undefined) return { lang: defaultLanguage };
  const lang = supportedLanguages.find((language) => language === value);
  return lang ? { lang } : undefined;
}

const languageError = 'lang must be en or ru';

const decimalDigits = /^\d+$/;

function positiveInteger(value: unknown, fallback: number): number | undefined {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !decimalDigits.test(value)) return undefined;
  const integer = Number(value);
  return Number.isSafeInteger(integer) && integer > 0 ? integer : undefined;
}

function readListQuery(query: Record<string, unknown>): Required<ListGeneraQuery> | string {
  const language = readLanguage(query.lang);
  if (!language) return languageError;
  const page = positiveInteger(query.page, 1);
  const pageSize = positiveInteger(query.pageSize, 24);
  if (page === undefined || pageSize === undefined || pageSize > 100) {
    return 'page must be a positive integer and pageSize must be between 1 and 100';
  }
  const { q } = query;
  if (q !== undefined && typeof q !== 'string') return 'q must be a single string';
  return { ...language, page, pageSize, q: q ?? '' };
}

function normalizeSearch(value: string) {
  return value.trim().normalize('NFC').toLowerCase();
}

function prepareLanguage(paleo: Paleo, language: PaleoLanguage) {
  const groups = paleo.getVocabulary(language);
  const vocabulary: VocabularyResponse = {
    ...groups,
    diet: groups.diet ?? {},
    locomotion: groups.locomotion ?? {},
    speciesStatus: groups.speciesStatus ?? {},
    epochs: groups.epochs ?? {},
    stages: groups.stages ?? {},
    periodResolution: groups.periodResolution ?? {},
    placement: groups.placement ?? {},
  };

  const nodes = new Map<string, TaxonomyNode>();
  function getNode(key: string): TaxonomyNode {
    const cached = nodes.get(key);
    if (cached) return cached;

    const treeNodes = vocabulary.treeNodes;
    const treeLabel = treeNodes && Object.hasOwn(treeNodes, key) ? treeNodes[key] : undefined;
    const displayName = paleo.getEntity('clades', key, language)?.displayName ?? treeLabel ?? key;
    const node = { key, displayName };
    nodes.set(key, node);
    return node;
  }

  const uncertain = new Set<string>();
  const summaries = new Map<string, GenusSummary>();
  for (const key of paleo.genusKeys) {
    const genus = paleo.getEntity('genera', key, language);
    if (genus?.placement === 'incertae sedis') uncertain.add(key);
    if (genus) summaries.set(key, toGenusSummary(key, genus, getNode));
  }

  return {
    vocabulary,
    getNode,
    summaries,
    branch: createBranches(
      paleo.tree,
      summaries,
      (key) => {
        const record = paleo.getEntity('clades', key, language);
        return {
          ...getNode(key),
          rank:
            record?.rank && record.rank !== 'unranked'
              ? ((language === 'ru' ? rankLabels.get(record.rank) : undefined) ??
                vocabulary.cladeRank?.[record.rank] ??
                record.rank)
              : undefined,
          dispute: record?.dispute?.summary,
        };
      },
      uncertain
    ),
  };
}

export function createPaleoRouter(paleo: Paleo) {
  const router = Router();
  for (const warning of paleo.warnings) console.warn(warning);
  if (paleo.issues.length) {
    console.warn(
      `Open Paleo has ${paleo.issues.length} localization issue(s). Run localization:validate for details.`
    );
  }

  const languages = {
    en: prepareLanguage(paleo, 'en'),
    ru: prepareLanguage(paleo, 'ru'),
  };

  const search = {
    en: createTaxaSearch(languages.en.branch),
    ru: createTaxaSearch(languages.ru.branch),
  };
  const projections = new Map<PaleoLanguage, ReturnType<typeof projectPeriods>>();
  router.get('/periods', (req, res) => {
    const params = readLanguage(req.query.lang);
    if (!params) return sendError(res, 400, 'bad_request', languageError);
    const data = projections.get(params.lang) ?? projectPeriods(paleo, params.lang);
    projections.set(params.lang, data);
    res.json(data);
  });
  router.get('/taxa', (req, res) => {
    const params = readLanguage(req.query.lang);
    const q = req.query.q;
    if (!params || typeof q !== 'string' || !q.trim())
      return sendError(res, 400, 'bad_request', 'Expected a search term and valid language');
    res.json(search[params.lang](q));
  });
  router.get('/genera/:name/context', (req, res) => {
    const params = readLanguage(req.query.lang);
    const stage = req.query.stage;
    if (
      !params ||
      (stage !== undefined &&
        (typeof stage !== 'string' || !Object.hasOwn(paleo.timescale?.stages ?? {}, stage)))
    )
      return sendError(res, 400, 'bad_request', 'Invalid language or stage');
    const result = genusContext(
      paleo,
      params.lang,
      req.params.name,
      languages[params.lang].branch,
      stage
    );
    if (!result) return sendError(res, 404, 'not_found', 'Unknown genus');
    res.json(result);
  });
  router.get('/clades/:key/children', (req, res) => {
    const params = readLanguage(req.query.lang);
    const offset = req.query.offset === '0' ? 0 : positiveInteger(req.query.offset, 0);
    if (!params || offset === undefined)
      return sendError(res, 400, 'bad_request', 'Invalid language or offset');
    const result = languages[params.lang].branch(req.params.key, offset);
    if (!result) return sendError(res, 404, 'not_found', 'Unknown clade');
    res.json(result);
  });
  router.get('/metadata', (req, res: Response<PaleoMetadataResponse | PaleoErrorResponse>) => {
    if (!readLanguage(req.query.lang)) return sendError(res, 400, 'bad_request', languageError);
    const { version, schema_version, license, attribution, paleogeography } = paleo.metadata;
    res.json({
      version,
      schemaVersion: schema_version,
      source: {
        name: 'Open Paleo',
        url: 'https://github.com/open-paleo/data',
        attribution,
      },
      license,
      ...(paleogeography && {
        paleogeography: {
          model: paleogeography.model,
          citation: paleogeography.citation,
          license: paleogeography.license,
        },
      }),
      supportedLanguages: [...supportedLanguages],
      defaultLanguage,
    });
  });

  router.get('/vocabulary', (req, res: Response<VocabularyResponse | PaleoErrorResponse>) => {
    const params = readLanguage(req.query.lang);
    if (!params) return sendError(res, 400, 'bad_request', languageError);
    const { lang: language } = params;
    res.json(languages[language].vocabulary);
  });

  router.get('/genera', (req, res: Response<ListGeneraResponse | PaleoErrorResponse>) => {
    const parsed = readListQuery(req.query);
    if (typeof parsed === 'string') return sendError(res, 400, 'bad_request', parsed);
    const { lang: language, page, pageSize, q } = parsed;
    const query = normalizeSearch(q);
    const summaries = [...languages[language].summaries.values()];
    const matches = query
      ? summaries.filter(
          ({ genus, displayName }) =>
            normalizeSearch(genus).includes(query) || normalizeSearch(displayName).includes(query)
        )
      : summaries;
    const total = matches.length;
    const offset = (page - 1) * pageSize;
    const items = offset < total ? matches.slice(offset, offset + pageSize) : [];
    res.json({ items, page, pageSize, total });
  });

  function sendGenus(
    name: string,
    language: PaleoLanguage,
    res: Response<GenusDetail | PaleoErrorResponse>
  ) {
    const { summaries, getNode, vocabulary } = languages[language];
    const genus = paleo.getEntity('genera', name, language);
    const summary = summaries.get(name);
    if (!genus || !summary) {
      sendError(res, 404, 'not_found', 'Open Paleo record not found');
      return;
    }

    res.json(toGenusDetail(summary, genus, getNode, vocabulary));
  }

  router.get<GenusPathParams, GenusDetail | PaleoErrorResponse>('/genera/:name', (req, res) => {
    const params = readLanguage(req.query.lang);
    if (!params) return sendError(res, 400, 'bad_request', languageError);
    sendGenus(req.params.name, params.lang, res);
  });

  router.get<
    SectionPathParams & { section: string },
    CladeResponse | StratigraphyResponse | GenusDetail | PaleoErrorResponse
  >('/:section/:id', (req, res) => {
    const { section, id } = req.params;
    const params = readLanguage(req.query.lang);
    if (!params) return sendError(res, 400, 'bad_request', languageError);
    // Encoded section names can bypass the static genus route.
    if (section === 'genera') return sendGenus(id, params.lang, res);
    if (section === 'clades') {
      const clade = paleo.getEntity(section, id, params.lang);
      if (clade) {
        res.json(toClade(clade));
        return;
      }
    } else if (section === 'stratigraphy') {
      const unit = paleo.getEntity(section, id, params.lang);
      if (unit) {
        res.json(toStratigraphy(unit));
        return;
      }
    } else {
      return sendError(res, 404, 'not_found', 'Open Paleo section not found');
    }
    sendError(res, 404, 'not_found', 'Open Paleo record not found');
  });

  router.use((_req, res) => {
    sendError(res, 404, 'not_found', 'Open Paleo route not found');
  });
  router.use(handleError);
  return router;
}
