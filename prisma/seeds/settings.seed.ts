import type { Prisma } from '../../src/generated/prisma/client.js';

export async function seedSettings(tx: Prisma.TransactionClient) {
  await tx.platformSetting.createMany({
    data: [
      { key: 'defaultTimezone', version: 1, value: 'Asia/Yangon' },
      { key: 'supportedLocales', version: 1, value: ['en', 'my'] },
    ],
    skipDuplicates: true,
  });
}
