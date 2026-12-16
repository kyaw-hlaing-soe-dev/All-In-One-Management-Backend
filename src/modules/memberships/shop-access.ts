import { ForbiddenException } from '@nestjs/common';
import type { Prisma, BusinessRole } from '../../generated/prisma/client.js';
import { activeShopRole } from './policies/membership.policy.js';
export type ShopIdentity = {
  subject: string;
  organization?: string;
  shopRole?: BusinessRole;
};
export async function requireShopMember(
  tx: Prisma.TransactionClient,
  identity: ShopIdentity,
  businessId: string,
) {
  const { subject, organization, shopRole } = identity;
  if (!organization || !shopRole) throw new ForbiddenException();
  const member = await tx.businessMember.findFirst({
    where: {
      businessId,
      user: { clerkId: subject },
      business: { clerkOrgId: organization },
    },
    include: { user: true, business: true },
  });
  if (
    !member ||
    activeShopRole(member.user, member.business, member) !== shopRole
  )
    throw new ForbiddenException();
  return member;
}
export async function requireShopRole(
  tx: Prisma.TransactionClient,
  identity: ShopIdentity,
  businessId: string,
) {
  return (await requireShopMember(tx, identity, businessId)).role;
}
