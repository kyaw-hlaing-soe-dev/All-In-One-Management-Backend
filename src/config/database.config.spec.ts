import { afterEach, describe, expect, it, vi } from 'vitest';
import { migrationUrl, runtimeUrl } from './database.config.js';

describe('database URL configuration', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('requires a valid PostgreSQL runtime URL', () => {
    vi.stubEnv('DATABASE_URL', '');
    expect(() => runtimeUrl()).toThrow('Set DATABASE_URL');

    vi.stubEnv('DATABASE_URL', 'https://db.example.test');
    expect(() => runtimeUrl()).toThrow(
      'DATABASE_URL must be a valid PostgreSQL URL',
    );
  });

  it('uses the direct URL for Prisma CLI operations when provided', () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://localhost/shop');
    vi.stubEnv('DIRECT_URL', 'postgresql://db.example.test/shop');

    expect(migrationUrl()).toBe('postgresql://db.example.test/shop');
  });

  it('falls back to a local runtime URL but not a remote pooled URL', () => {
    vi.stubEnv('DIRECT_URL', '');
    vi.stubEnv('DATABASE_URL', 'postgresql://localhost/shop');
    expect(migrationUrl()).toBe('postgresql://localhost/shop');

    vi.stubEnv('DATABASE_URL', 'postgresql://db.example.test/shop');
    expect(migrationUrl()).toBeUndefined();
  });

  it('rejects malformed direct URLs rather than silently ignoring them', () => {
    vi.stubEnv('DIRECT_URL', 'postgres://');
    vi.stubEnv('DATABASE_URL', 'postgresql://localhost/shop');

    expect(() => migrationUrl()).toThrow(
      'DIRECT_URL must be a valid PostgreSQL URL',
    );
  });
});
