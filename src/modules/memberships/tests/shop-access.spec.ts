import { ForbiddenException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { describe, expect, it, vi } from 'vitest';
import { requireShopMember } from '../shop-access.js';

describe('requireShopMember', () => {
  it('scopes membership lookup to the verified user and organization', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const tx = {
      businessMember: { findFirst },
    } as unknown as Prisma.TransactionClient;

    await expect(
      requireShopMember(
        tx,
        {
          subject: 'clerk-user',
          organization: 'clerk-org-a',
          shopRole: 'OWNER',
        },
        'business-id',
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        businessId: 'business-id',
        user: { clerkId: 'clerk-user' },
        business: { clerkOrgId: 'clerk-org-a' },
      },
      include: { user: true, business: true },
    });
  });
});
