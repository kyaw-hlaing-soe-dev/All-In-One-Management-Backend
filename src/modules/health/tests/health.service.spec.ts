import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { HealthService } from '../health.service.js';

describe('HealthService', () => {
  it('reports liveness without checking database readiness', () => {
    const database = { check: vi.fn() };
    const health = new HealthService(database);

    expect(health.live()).toEqual({ status: 'ok' });
    expect(database.check).not.toHaveBeenCalled();
  });

  it('reports readiness when the database responds', async () => {
    const database = { check: vi.fn().mockResolvedValue(undefined) };
    const health = new HealthService(database);

    await expect(health.ready()).resolves.toEqual({
      status: 'ok',
      checks: { database: 'ok' },
    });
  });

  it('returns service unavailable when the database check fails', async () => {
    const database = { check: vi.fn().mockRejectedValue(new Error('offline')) };
    const health = new HealthService(database);

    await expect(health.ready()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
