import { z } from 'zod';

const interval = z.strictObject({
  note: z.string().optional(),
  id: z.string(),
  name: z.string(),
  parent: z.string().nullable(),
  period: z.string(),
  kind: z.enum(['period', 'epoch', 'stage']),
  older: z.number(),
  younger: z.number(),
});

export const periodsSchema = z.strictObject({
  events: z.array(
    z.strictObject({
      ids: z.array(z.string()),
      title: z.string(),
      body: z.string(),
      source: z.string(),
      url: z.url(),
    })
  ),
  units: z.array(interval).min(1),
  genera: z.array(
    z.strictObject({
      name: z.string(),
      displayName: z.string(),
      records: z.record(z.string(), z.int().positive()),
    })
  ),
});

export type PeriodsData = z.infer<typeof periodsSchema>;

export type Interval = z.infer<typeof interval>;
