import { it, expect } from 'vitest';
import { periodStart } from '../services/dashboard-period.js';

it.each([
  ['today', '2026-01-01T17:29:59Z', '2025-12-31T17:30:00.000Z'],
  ['today', '2026-01-01T17:30:00Z', '2026-01-01T17:30:00.000Z'],
  ['week', '2026-01-01T17:30:00Z', '2025-12-26T17:30:00.000Z'],
  ['month', '2024-02-29T17:29:59Z', '2024-01-31T17:30:00.000Z'],
  ['month', '2024-02-29T17:30:00Z', '2024-02-29T17:30:00.000Z'],
] as const)('%s starts at Yangon midnight for %s', (period, now, expected) => {
  expect(periodStart(period, new Date(now)).toISOString()).toBe(expected);
});
