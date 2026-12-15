import type { Prisma } from '../../src/generated/prisma/client.js';

export async function seedAdmin(tx: Prisma.TransactionClient) {
  const authId = '00000000-0000-4000-8000-000000000001';
  const user = await tx.user.upsert({
    where: { authId },
    create: { authId, displayName: 'Demo Administrator' },
    update: {},
  });
  await tx.$queryRaw`SELECT set_config('ordexa.request_id','demo-foundation',true)`;
  const admin = await tx.platformAdmin.upsert({
    where: { userId: user.id },
    create: { userId: user.id, role: 'SUPER_ADMIN' },
    update: {},
  });
  await tx.$queryRaw`SELECT set_config('ordexa.admin_id',${admin.id},true)`;
}
