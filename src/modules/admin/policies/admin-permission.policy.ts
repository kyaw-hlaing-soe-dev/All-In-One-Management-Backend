import type { PlatformAdmin, User } from '../../../generated/prisma/client.js';

// The assurance level comes from a verified Supabase session only.
export function canAdminister(
  user: Pick<User, 'id' | 'status'>,
  grant: Pick<PlatformAdmin, 'userId' | 'status' | 'role' | 'revokedAt'> | null,
  assurance: string,
) {
  return (
    user.status === 'ACTIVE' &&
    assurance === 'aal2' &&
    grant?.userId === user.id &&
    grant.status === 'ACTIVE' &&
    grant.role === 'SUPER_ADMIN' &&
    grant.revokedAt === null
  );
}
