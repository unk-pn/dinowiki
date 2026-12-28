import { z } from 'zod';

import { paleoErrorCodes } from './constants';

export const paleoErrorCodeSchema = z.enum(paleoErrorCodes);
export type PaleoErrorCode = z.infer<typeof paleoErrorCodeSchema>;

export const paleoErrorResponseSchema = z.strictObject({
  error: z.strictObject({ code: paleoErrorCodeSchema, message: z.string() }),
});
export type PaleoErrorResponse = z.infer<typeof paleoErrorResponseSchema>;
