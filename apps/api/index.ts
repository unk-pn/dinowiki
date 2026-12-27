import cors from 'cors';
import express from 'express';

import { allowedWebOrigin, apiHost, apiPort } from './config';
import { registerHealth } from './health';
import { loadPaleo } from './paleo/load';
import { createPaleoRouter } from './paleo/routes';

const app = express();

app.use(cors({ origin: [allowedWebOrigin] }));

registerHealth(app);
app.use('/api/paleo', createPaleoRouter(await loadPaleo()));

app.listen(apiPort, apiHost, () => {
  console.log(`API is running on http://${apiHost}:${apiPort}`);
});
