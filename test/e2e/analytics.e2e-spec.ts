import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import request from 'supertest';
import { AnalyticsModule } from '../../src/modules/analytics/index.js';
import { PrismaService } from '../../src/infrastructure/database/prisma.service.js';

const shop = '00000000-0000-4000-8000-000000000010';
const path = '/api/v1/businesses/' + shop + '/dashboard';
const issuer = 'https://auth.example.invalid';
const db = {
  $transaction: vi
    .fn()
    .mockRejectedValue(new Error('private database message')),
};
const auth = vi.fn();
let app: INestApplication;
function token(sub = 'owner', exp = 2e10) {
  const payload = { sub, iss: issuer + '/auth/v1', aud: 'authenticated', exp };
  return (
    'test.' +
    Buffer.from(JSON.stringify(payload)).toString('base64url') +
    '.signature'
  );
}
beforeAll(async () => {
  vi.stubEnv('SUPABASE_URL', issuer);
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'fixture');
  vi.stubGlobal('fetch', auth);
  auth.mockImplementation(() =>
    Promise.resolve(Response.json({ id: 'owner' })),
  );
  const module = await Test.createTestingModule({ imports: [AnalyticsModule] })
    .overrideProvider(PrismaService)
    .useValue(db)
    .compile();
  app = module.createNestApplication();
  await app.init();
});
afterAll(async () => {
  await app?.close();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it('requires a verified subject and unexpired token', async () => {
  const get = () => request(app.getHttpServer()).get(path);
  await get().expect(401);
  auth.mockResolvedValueOnce(new Response(null, { status: 401 }));
  await get()
    .set('Authorization', 'Bearer ' + token())
    .expect(401);
  await get()
    .set('Authorization', 'Bearer ' + token('other'))
    .expect(401);
  await get()
    .set('Authorization', 'Bearer ' + token('owner', 1))
    .expect(401);
  expect(db.$transaction).not.toHaveBeenCalled();
});
it('rejects unknown periods and client privileges', async () => {
  for (const suffix of [
    '?period=all',
    '?role=OWNER',
    '?period=month&period=today',
  ]) {
    await request(app.getHttpServer())
      .get(path + suffix)
      .set('Cookie', 'ordexa_access=' + token())
      .expect(400);
  }
});
it('returns a safe error instead of zeros on database failure', async () => {
  const res = await request(app.getHttpServer())
    .get(path)
    .set('Authorization', 'Bearer ' + token())
    .expect(503);
  expect(res.body.error.code).toBe('UNAVAILABLE');
  expect(res.body.error.requestId).toBeTruthy();
  expect(res.text).not.toContain('private database');
});
