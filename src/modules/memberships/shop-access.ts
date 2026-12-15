import { ForbiddenException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { activeShopRole } from './policies/membership.policy.js';

export async function requireShopRole(
  tx: Prisma.TransactionClient,
  subject: string,
  businessId: string,
) {
  const member = await tx.businessMember.findFirst({
    where: { businessId, user: { authId: subject } },
    select: {
      businessId: true,
      userId: true,
      status: true,
      role: true,
      user: { select: { id: true, status: true } },
      business: { select: { id: true, status: true } },
    },
  });
  const role = member && activeShopRole(member.user, member.business, member);
  if (!role) throw new ForbiddenException();
  return role;
}
