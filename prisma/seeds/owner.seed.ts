import type { Prisma } from '../../src/generated/prisma/client.js';

export async function seedShops(tx: Prisma.TransactionClient) {
  for (const [index, name] of ['Mingalar Books', 'ရွှေပန်းဆိုင်'].entries()) {
    const businessId = '00000000-0000-4000-8000-00000000001' + index;
    await tx.business.upsert({
      where: { id: businessId },
      create: { id: businessId, name },
      update: {},
    });
    await tx.businessProfile.upsert({
      where: { businessId },
      create: {
        businessId,
        description: index ? 'လတ်ဆတ်သောပန်းများ' : 'Books in English and Myanmar',
      },
      update: {},
    });
    for (const [i, role] of (
      ['OWNER', 'MANAGER', 'STAFF'] as const
    ).entries()) {
      const authId = '00000000-0000-4000-8000-0000000001' + index + i;
      const displayName = index
        ? ['သီတာ', 'ဇော်ဇော်', 'စုစု'][i]
        : ['May', 'Aung', 'Lin'][i];
      const { id: userId } = await tx.user.upsert({
        where: { authId },
        create: { authId, displayName },
        update: {},
      });
      await tx.businessMember.upsert({
        where: { businessId_userId: { businessId, userId } },
        create: { businessId, userId, role },
        update: {},
      });
    }
  }
}
