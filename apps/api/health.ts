import type { Express, Response } from 'express';

import type { HealthResponse } from '@dinowiki/contracts';

export function registerHealth(app: Express) {
  app.get('/api/health', (_req, res: Response<HealthResponse>) => {
    res.status(200).json({ status: 'ok' });
  });
}
