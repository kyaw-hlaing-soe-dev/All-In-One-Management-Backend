import { it, expect } from 'vitest';
import { canAdminister } from '../../src/modules/admin/policies/admin-permission.policy.js';
import { activeShopRole } from '../../src/modules/memberships/policies/membership.policy.js';

const user = { id: 'person', status: 'ACTIVE' } as const;
const shop = { id: 'shop', status: 'ACTIVE' } as const;
const grant = {
  userId: user.id,
  status: 'ACTIVE',
  role: 'SUPER_ADMIN',
  revokedAt: null,
} as const;
const member = {
  userId: user.id,
  businessId: shop.id,
  status: 'ACTIVE',
  role: 'OWNER',
} as const;

it('requires a separate active grant and verified MFA even for owners', () => {
  expect(canAdminister(user, null, 'aal2')).toBe(false);
  expect(canAdminister(user, grant, 'aal1')).toBe(false);
  expect(canAdminister(user, { ...grant, userId: 'other' }, 'aal2')).toBe(
    false,
  );
  expect(canAdminister(user, { ...grant, revokedAt: new Date() }, 'aal2')).toBe(
    false,
  );
  expect(canAdminister(user, { ...grant, status: 'SUSPENDED' }, 'aal2')).toBe(
    false,
  );
  expect(canAdminister(user, grant, 'aal2')).toBe(true);
  expect(activeShopRole(user, shop, null)).toBeNull();
  expect(activeShopRole(user, shop, member)).toBe('OWNER');
});

it('rejects inactive accounts, shops, memberships and mismatched scope', () => {
  const suspended = { ...user, status: 'SUSPENDED' } as const;
  expect(canAdminister(suspended, grant, 'aal2')).toBe(false);
  expect(activeShopRole(suspended, shop, member)).toBeNull();
  expect(
    activeShopRole(user, { ...shop, status: 'SUSPENDED' }, member),
  ).toBeNull();
  expect(
    activeShopRole(user, shop, { ...member, status: 'SUSPENDED' }),
  ).toBeNull();
  expect(
    activeShopRole(user, shop, { ...member, businessId: 'other' }),
  ).toBeNull();
  expect(activeShopRole(user, shop, { ...member, userId: 'other' })).toBeNull();
});
