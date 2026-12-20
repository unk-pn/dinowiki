import express from 'express';
import cors from 'cors';
import { apiHost, apiPort, allowedWebOrigin } from './config';
import { createPaleoRouter } from './paleo/routes';
import { loadPaleo } from './paleo/load';

const app = express();

app.use(cors({ origin: [allowedWebOrigin] }));

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/paleo', createPaleoRouter(await loadPaleo()));

app.listen(apiPort, apiHost, () => {
  console.log(`API is running on http://${apiHost}:${apiPort}`);
});
