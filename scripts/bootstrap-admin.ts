import { createClerkClient } from '@clerk/backend';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DIRECT_URL;
const subject = process.argv[2];
const fixture =
  process.env.APP_ENV === 'test' &&
  connectionString &&
  new URL(connectionString).hostname === '127.0.0.1' &&
  new URL(connectionString).pathname === '/ordexa_upgrade';
if (
  !connectionString ||
  (!fixture && !/^user_[A-Za-z0-9]+$/.test(subject ?? '')) ||
  (fixture &&
    !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(subject ?? ''))
) {
  throw new Error('Supply an operator DIRECT_URL and a verified Clerk user ID');
}
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
try {
  if (!fixture) {
    const u = await createClerkClient({
      secretKey: process.env.CLERK_SECRET_KEY,
    }).users.getUser(subject);
    if (
      !u.twoFactorEnabled ||
      u.banned ||
      u.locked ||
      u.primaryEmailAddress?.verification?.status !== 'verified'
    )
      throw Error('MFA required');
  }
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`LOCK TABLE public.platform_admins IN SHARE ROW EXCLUSIVE MODE`;
    if (await tx.platformAdmin.count()) throw new Error('Already provisioned');
    if (fixture) {
      const verified = await tx.$queryRaw`
      SELECT 1 FROM auth.users u
      WHERE u.id = ${subject}::uuid AND u.deleted_at IS NULL
        AND (u.banned_until IS NULL OR u.banned_until <= now())
        AND (u.email_confirmed_at IS NOT NULL OR u.phone_confirmed_at IS NOT NULL)
        AND EXISTS (SELECT FROM auth.mfa_factors f WHERE f.user_id = u.id AND f.status = 'verified')
      FOR UPDATE`;
      if (!Array.isArray(verified) || !verified.length)
        throw new Error('Verified identity and MFA enrollment required');
    }
    const user = await tx.user.upsert({
      where: fixture ? { authId: subject } : { clerkId: subject },
      create: {
        ...(fixture ? { authId: subject } : { clerkId: subject }),
        displayName: 'Platform administrator',
      },
      update: {},
    });
    await tx.$queryRaw`SELECT set_config('ordexa.request_id',${randomUUID()},true)`;
    await tx.platformAdmin.create({
      data: { userId: user.id, role: 'SUPER_ADMIN' },
    });
  });
  console.log('Initial Super Admin provisioned');
} catch {
  console.error(
    'Bootstrap refused. Check identity, MFA, existing grants and operator access.',
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
