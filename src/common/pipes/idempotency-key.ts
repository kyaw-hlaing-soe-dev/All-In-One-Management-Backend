import { z } from 'zod';
import { parse } from './parse.js';

export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/);

export function parseIdempotencyKey(rawKey: string): string {
  return parse(idempotencyKeySchema, rawKey);
}
