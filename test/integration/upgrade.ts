import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../src/infrastructure/database/prisma.service.js';

const url = new URL(process.env.DATABASE_URL ?? '');
assert(
  process.env.APP_ENV === 'test' &&
    url.hostname === '127.0.0.1' &&
    url.pathname === '/ordexa_upgrade' &&
    !url.search,
);
assert(process.env.DATABASE_URL === process.env.DIRECT_URL);
const db = new PrismaService();
const subject = randomUUID();
function bootstrap() {
  return spawnSync(
    process.execPath,
    ['--import', 'tsx', 'scripts/bootstrap-admin.ts', subject],
    { encoding: 'utf8' },
  ).status;
}
try {
  // Run once on a disposable cluster with no application tables.
  await db.$executeRaw`CREATE SCHEMA auth`;
  await db.$executeRaw`CREATE TABLE auth.users(id uuid PRIMARY KEY, deleted_at timestamptz, banned_until timestamptz, email_confirmed_at timestamptz, phone_confirmed_at timestamptz)`;
  await db.$executeRaw`CREATE TABLE auth.mfa_factors(user_id uuid REFERENCES auth.users(id), status text)`;
  await db.$executeRaw`INSERT INTO auth.users(id,email_confirmed_at) VALUES(${subject}::uuid,now())`;
  assert.equal(
    spawnSync('prisma', ['migrate', 'deploy'], { stdio: 'inherit' }).status,
    0,
  );
  assert.equal(bootstrap(), 1);
  assert.equal(await db.platformAdmin.count(), 0);
  await db.$executeRaw`INSERT INTO auth.mfa_factors VALUES (${subject}::uuid,'verified')`;
  assert.equal(bootstrap(), 0);
  assert.equal(bootstrap(), 1);
  const first = await db.platformAdmin.findFirstOrThrow({
    include: { user: true },
  });
  assert.equal(first.user.authId, subject);
  const second = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT set_config('ordexa.admin_id',${first.id},true), set_config('ordexa.request_id','grant',true)`;
    const user = await tx.user.create({
      data: { authId: randomUUID(), displayName: 'Second' },
    });
    return tx.platformAdmin.create({
      data: { userId: user.id, role: 'SUPER_ADMIN', grantedBy: first.id },
    });
  });
  function revoke(actor: string, target: string) {
    return db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT set_config('ordexa.admin_id',${actor},true), set_config('ordexa.request_id','revoke',true)`;
      return tx.platformAdmin.update({
        where: { id: target },
        data: { status: 'SUSPENDED', revokedAt: new Date() },
      });
    });
  }
  const results = await Promise.allSettled([
    revoke(first.id, second.id),
    revoke(second.id, first.id),
  ]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(
    await db.platformAdmin.count({ where: { status: 'ACTIVE' } }),
    1,
  );
  assert.equal(await db.adminAuditLog.count(), 3);
  console.log(
    'Verified existing Auth fixture, one-time MFA bootstrap and competing revocations',
  );
} finally {
  await db.$disconnect();
}
