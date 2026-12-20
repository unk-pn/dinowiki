import { Router, type ErrorRequestHandler, type Response } from 'express';
import { entitySections } from './catalog';
import type { loadPaleo } from './load';
import { isRecord } from './localization';

type Paleo = Awaited<ReturnType<typeof loadPaleo>>;

function sendError(
  res: Response,
  status: 400 | 404 | 500,
  code: string,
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

export function createPaleoRouter(paleo: Paleo) {
  const router = Router();
  for (const warning of paleo.warnings) console.warn(warning);
  if (paleo.issues.length) {
    console.warn(
      `Open Paleo has ${paleo.issues.length} localization issue(s). Run localization:validate for details.`
    );
  }

  router.get('/metadata', (_req, res) => {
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
      paleogeography: paleogeography && {
        model: paleogeography.model,
        citation: paleogeography.citation,
        license: paleogeography.license,
      },
    });
  });

  router.get('/vocabulary', (req, res) => {
    const language = req.query.lang ?? 'en';
    if (language !== 'en' && language !== 'ru') {
      sendError(res, 400, 'bad_request', 'lang must be en or ru');
      return;
    }
    res.json(paleo.getVocabulary(language));
  });

  router.get('/:section/:id', (req, res) => {
    const { section, id } = req.params;
    const language = req.query.lang ?? 'en';
    if (language !== 'en' && language !== 'ru') {
      sendError(res, 400, 'bad_request', 'lang must be en or ru');
      return;
    }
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
