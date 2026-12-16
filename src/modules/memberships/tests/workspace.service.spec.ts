import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { WorkspaceService } from '../services/workspace.service.js';

describe('WorkspaceService', () => {
  const activeProfile = {
    email: 'owner@example.test',
    emailVerified: true,
    displayName: 'Shop Owner',
    banned: false,
    locked: false,
  };
  const member = { name: 'Ordexa Shop', role: 'OWNER' as const };

  it('creates a shop workspace only for a verified Clerk organization member', async () => {
    const identity = {
      profile: vi.fn().mockResolvedValue(activeProfile),
      membership: vi.fn().mockResolvedValue(member),
    };
    const workspaces = {
      synchronize: vi.fn().mockResolvedValue(undefined),
      findSession: vi.fn().mockResolvedValue({
        id: 'user-id',
        status: 'ACTIVE',
        displayName: 'Shop Owner',
        email: 'owner@example.test',
        memberships: [
          {
            businessId: 'business-id',
            role: 'OWNER',
            business: { name: 'Ordexa Shop' },
          },
        ],
      }),
    };
    const service = new WorkspaceService(identity, workspaces);

    const result = await service.sync('clerk-user', 'clerk-org');

    expect(workspaces.synchronize).toHaveBeenCalledWith({
      subject: 'clerk-user',
      email: 'owner@example.test',
      displayName: 'Shop Owner',
      organization: 'clerk-org',
      membership: member,
    });
    expect(result.data.businesses).toEqual([
      expect.objectContaining({ id: 'business-id', role: 'OWNER' }),
    ]);
  });

  it('rejects unverified identities before writing workspace data', async () => {
    const identity = {
      profile: vi.fn().mockResolvedValue({
        ...activeProfile,
        emailVerified: false,
      }),
      membership: vi.fn(),
    };
    const workspaces = {
      synchronize: vi.fn(),
      findSession: vi.fn(),
    };
    const service = new WorkspaceService(identity, workspaces);

    await expect(
      service.sync('clerk-user', 'clerk-org'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(workspaces.synchronize).not.toHaveBeenCalled();
    expect(identity.membership).not.toHaveBeenCalled();
  });

  it('rejects organization sessions without a current Clerk membership', async () => {
    const identity = {
      profile: vi.fn().mockResolvedValue(activeProfile),
      membership: vi.fn().mockResolvedValue(null),
    };
    const workspaces = {
      synchronize: vi.fn(),
      findSession: vi.fn(),
    };
    const service = new WorkspaceService(identity, workspaces);

    await expect(
      service.sync('clerk-user', 'clerk-org'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(workspaces.synchronize).not.toHaveBeenCalled();
  });

  it('registers a Clerk organization idempotently for its owner', async () => {
    const identity = {
      profile: vi.fn().mockResolvedValue(activeProfile),
      membership: vi.fn().mockResolvedValue(member),
    };
    const workspaces = {
      synchronize: vi.fn().mockResolvedValue(undefined),
      findSession: vi.fn().mockResolvedValue({
        id: 'user-id',
        status: 'ACTIVE',
        displayName: 'Shop Owner',
        email: 'owner@example.test',
        memberships: [
          {
            businessId: 'business-id',
            role: 'OWNER',
            business: { name: 'Ordexa Shop' },
          },
        ],
      }),
    };
    const service = new WorkspaceService(identity, workspaces);

    await expect(
      service.register('clerk-user', 'clerk-org'),
    ).resolves.toEqual({
      data: expect.objectContaining({ id: 'business-id', role: 'OWNER' }),
    });
    await expect(
      service.register('clerk-user', 'clerk-org'),
    ).resolves.toEqual({
      data: expect.objectContaining({ id: 'business-id', role: 'OWNER' }),
    });
    expect(workspaces.synchronize).toHaveBeenCalledTimes(2);
  });

  it('rejects registration without an organization or an owner role before writing', async () => {
    const identity = {
      profile: vi.fn().mockResolvedValue(activeProfile),
      membership: vi.fn().mockResolvedValue({ ...member, role: 'STAFF' as const }),
    };
    const workspaces = {
      synchronize: vi.fn(),
      findSession: vi.fn(),
    };
    const service = new WorkspaceService(identity, workspaces);

    await expect(service.register('clerk-user')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(
      service.register('clerk-user', 'clerk-org'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(identity.profile).toHaveBeenCalledTimes(1);
    expect(workspaces.synchronize).not.toHaveBeenCalled();
  });
});
