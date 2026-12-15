import { runtimeUrl } from '../src/config/database.config.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { seedAdmin } from './seeds/admin.seed.js';
import { seedShops } from './seeds/owner.seed.js';
import { seedSettings } from './seeds/settings.seed.js';

const target = new URL(runtimeUrl());
if (
  !['local', 'test'].includes(process.env.APP_ENV ?? '') ||
  process.env.NODE_ENV === 'production' ||
  !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
  !['/ordexa_dev', '/ordexa_test'].includes(target.pathname) ||
  target.search
) {
  throw new Error('Use an isolated local ordexa_dev or ordexa_test database');
}
const db = new PrismaService();
try {
  await db.$transaction(async (tx) => {
    await seedAdmin(tx);
    await seedShops(tx);
    await seedSettings(tx);
  });
} finally {
  await db.$disconnect();
}
