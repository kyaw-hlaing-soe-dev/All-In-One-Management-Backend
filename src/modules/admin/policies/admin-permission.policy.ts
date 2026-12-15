// The assurance level comes from a verified Supabase session only.
export function canAdminister(
  user: { id: string; status: string },
  grant: {
    userId: string;
    status: string;
    role: string;
    revokedAt: Date | null;
  } | null,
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
