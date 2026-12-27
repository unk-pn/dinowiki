import { createHash } from 'node:crypto';

export function sourceHash(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

export function specimenSourceHash(
  text: string,
  ids: readonly string[]
): string {
  return sourceHash(JSON.stringify([text, [...new Set(ids)].sort()]));
}

const sha256Pattern = /^[a-f0-9]{64}$/;

export function isSourceHash(value: unknown): value is string {
  return typeof value === 'string' && sha256Pattern.test(value);
}
