// Local production-browser fixture. Only the server prefetch for this query fails.
import cors from 'cors';
import express from 'express';

import { allowedWebOrigin, apiHost, apiPort } from './config';
import { loadPaleo } from './paleo/load';
import { createPaleoRouter } from './paleo/routes';

const app = express();
app.use(cors({ origin: [allowedWebOrigin] }));
app.get('/ready', (_req, res) => {
  res.sendStatus(200);
});
app.get('/api/paleo/genera', (req, res, next) => {
  if (req.query.q === 'Aardonyx' && !req.headers.origin) {
    res.sendStatus(503);
    return;
  }
  next();
});
app.use('/api/paleo', createPaleoRouter(await loadPaleo()));
app.listen(apiPort, apiHost);
