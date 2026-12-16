import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../../infrastructure/database/prisma.service.js';
import { WorkspaceRepository } from '../repositories/workspace.repository.js';

describe('WorkspaceRepository', () => {
  it('keeps internal user and business UUIDs when linking Clerk identities', async () => {
    const tx = {
      user: {
        upsert: vi.fn().mockResolvedValue({
          id: 'existing-user-uuid',
          status: 'ACTIVE',
        }),
      },
      business: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'existing-business-uuid',
        }),
        upsert: vi.fn(),
      },
      businessProfile: { upsert: vi.fn() },
      businessMember: { upsert: vi.fn() },
      platformSetting: { findFirst: vi.fn() },
    };
    const db = {
      $transaction: vi.fn((work: (transaction: typeof tx) => Promise<void>) =>
        work(tx),
      ),
    } as unknown as PrismaService;
    const repository = new WorkspaceRepository(db);

    await repository.synchronize({
      subject: 'clerk-user',
      email: 'owner@example.test',
      displayName: 'Shop Owner',
      organization: 'clerk-org',
      membership: { name: 'Ordexa Shop', role: 'OWNER' },
    });

    expect(tx.user.upsert).toHaveBeenCalledWith({
      where: { clerkId: 'clerk-user' },
      create: {
        clerkId: 'clerk-user',
        displayName: 'Shop Owner',
        email: 'owner@example.test',
      },
      update: { displayName: 'Shop Owner', email: 'owner@example.test' },
    });
    expect(tx.business.findUnique).toHaveBeenCalledWith({
      where: { clerkOrgId: 'clerk-org' },
    });
    expect(tx.businessMember.upsert).toHaveBeenCalledWith({
      where: {
        businessId_userId: {
          businessId: 'existing-business-uuid',
          userId: 'existing-user-uuid',
        },
      },
      create: {
        businessId: 'existing-business-uuid',
        userId: 'existing-user-uuid',
        role: 'OWNER',
      },
      update: { role: 'OWNER' },
    });
  });
});
