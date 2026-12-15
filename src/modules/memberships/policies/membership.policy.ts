import type {
  BusinessMember,
  Business,
  User,
} from '../../../generated/prisma/client.js';

export function activeShopRole(
  user: Pick<User, 'id' | 'status'>,
  shop: Pick<Business, 'id' | 'status'>,
  membership: Pick<
    BusinessMember,
    'userId' | 'businessId' | 'role' | 'status'
  > | null,
) {
  if (
    user.status !== 'ACTIVE' ||
    shop.status !== 'ACTIVE' ||
    membership?.status !== 'ACTIVE' ||
    membership.userId !== user.id ||
    membership.businessId !== shop.id
  )
    return null;
  return membership.role;
}
