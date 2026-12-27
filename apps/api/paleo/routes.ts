import type {
  GenusDetail,
  GenusPathParams,
  GenusSummary,
  ListGeneraResponse,
  PaleoErrorCode,
  PaleoErrorResponse,
  PaleoLanguage,
  PaleoMetadataResponse,
  TaxonomyNode,
  VocabularyResponse,
} from '@dinowiki/contracts';
import { Router, type ErrorRequestHandler, type Response } from 'express';
import { entitySections } from './catalog';
import type { loadPaleo } from './load';
import { isRecord } from './localization';
import { toGenusDetail, toGenusSummary } from './public';

type Paleo = Awaited<ReturnType<typeof loadPaleo>>;

const supportedLanguages = ['en', 'ru'] as const;
const defaultLanguage = 'en';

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
  const status = isRecord(error)
    ? (error.status ?? error.statusCode)
    : undefined;
  if (status === 400) {
    sendError(res, 400, 'bad_request', 'Invalid Open Paleo request');
  } else if (status === 404) {
    sendError(res, 404, 'not_found', 'Open Paleo resource not found');
  } else {
    console.error('Open Paleo request failed', error);
    sendError(res, 500, 'internal_error', 'Internal server error');
  }
};

function readLanguage(
  value: unknown,
  res: Response<PaleoErrorResponse>
): PaleoLanguage | undefined {
  if (value === undefined) return defaultLanguage;
  const language = supportedLanguages.find((language) => language === value);
  if (!language) sendError(res, 400, 'bad_request', 'lang must be en or ru');
  return language;
}

const decimalDigits = /^\d+$/;

function positiveInteger(value: unknown, fallback: number): number | undefined {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !decimalDigits.test(value)) return undefined;
  const integer = Number(value);
  return Number.isSafeInteger(integer) && integer > 0 ? integer : undefined;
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
    const treeLabel =
      treeNodes && Object.hasOwn(treeNodes, key) ? treeNodes[key] : undefined;
    const displayName =
      paleo.getEntity('clades', key, language)?.displayName ?? treeLabel ?? key;
    const node = { key, displayName };
    nodes.set(key, node);
    return node;
  }

  const summaries = new Map<string, GenusSummary>();
  for (const key of paleo.genusKeys) {
    const genus = paleo.getEntity('genera', key, language);
    if (genus) summaries.set(key, toGenusSummary(key, genus, getNode));
  }

  return { vocabulary, getNode, summaries };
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

  router.get(
    '/metadata',
    (req, res: Response<PaleoMetadataResponse | PaleoErrorResponse>) => {
      if (!readLanguage(req.query.lang, res)) return;
      const { version, schema_version, license, attribution, paleogeography } =
        paleo.metadata;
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
    }
  );

  router.get(
    '/vocabulary',
    (req, res: Response<VocabularyResponse | PaleoErrorResponse>) => {
      const language = readLanguage(req.query.lang, res);
      if (!language) return;
      res.json(languages[language].vocabulary);
    }
  );

  router.get(
    '/genera',
    (req, res: Response<ListGeneraResponse | PaleoErrorResponse>) => {
      const language = readLanguage(req.query.lang, res);
      if (!language) return;

      const page = positiveInteger(req.query.page, 1);
      const pageSize = positiveInteger(req.query.pageSize, 24);
      const { q } = req.query;
      if (page === undefined || pageSize === undefined || pageSize > 100) {
        sendError(
          res,
          400,
          'bad_request',
          'page must be a positive integer and pageSize must be between 1 and 100'
        );
        return;
      }
      if (q !== undefined && typeof q !== 'string') {
        sendError(res, 400, 'bad_request', 'q must be a single string');
        return;
      }

      const query = normalizeSearch(q ?? '');
      const summaries = [...languages[language].summaries.values()];
      const matches = query
        ? summaries.filter(
            ({ genus, displayName }) =>
              normalizeSearch(genus).includes(query) ||
              normalizeSearch(displayName).includes(query)
          )
        : summaries;
      const total = matches.length;
      const offset = (page - 1) * pageSize;
      const items =
        offset < total ? matches.slice(offset, offset + pageSize) : [];
      res.json({ items, page, pageSize, total });
    }
  );

  router.get<GenusPathParams, GenusDetail | PaleoErrorResponse>(
    '/genera/:name',
    (req, res) => {
      const language = readLanguage(req.query.lang, res);
      if (!language) return;

      const { name } = req.params;
      const { summaries, getNode, vocabulary } = languages[language];
      const genus = paleo.getEntity('genera', name, language);
      const summary = summaries.get(name);
      if (!genus || !summary) {
        sendError(res, 404, 'not_found', 'Open Paleo record not found');
        return;
      }

      res.json(toGenusDetail(summary, genus, getNode, vocabulary));
    }
  );

  router.get('/:section/:id', (req, res) => {
    const { section, id } = req.params;
    const language = readLanguage(req.query.lang, res);
    if (!language) return;
    const entitySection = entitySections.find((value) => value === section);
    if (!entitySection) {
      sendError(res, 404, 'not_found', 'Open Paleo section not found');
      return;
    }
    const entity = paleo.getEntity(entitySection, id, language);
    if (!entity) {
      sendError(res, 404, 'not_found', 'Open Paleo record not found');
      return;
    }
    res.json(entity);
  });

  router.use((_req, res) => {
    sendError(res, 404, 'not_found', 'Open Paleo route not found');
  });
  router.use(handleError);
  return router;
}
