import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { BusinessMember, Prisma } from '../../../generated/prisma/client.js';
import type { ShopService } from '../../memberships/index.js';
import { InventoryService } from '../services/inventory.service.js';

describe('InventoryService', () => {
  it('resolves the default warehouse and records an adjustment idempotently', async () => {
    const moveExecuteRaw = vi.fn().mockResolvedValue(1);
    const stockMovementCreate = vi.fn().mockResolvedValue({ id: 'mov-1' });
    const idempotencyFind = vi.fn().mockResolvedValue(null);
    const idempotencyCreate = vi.fn().mockResolvedValue({});
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      $executeRaw: moveExecuteRaw,
      idempotencyCommand: {
        findUnique: idempotencyFind,
        create: idempotencyCreate,
      },
      warehouse: {
        findFirst: vi.fn().mockResolvedValue({ id: 'wh-default' }),
      },
      productVariant: {
        findFirst: vi.fn().mockResolvedValue({ id: 'var-1' }),
      },
      inventory: {
        upsert: vi.fn().mockResolvedValue({}),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      stockMovement: {
        create: stockMovementCreate,
      },
    } as unknown as Prisma.TransactionClient;

    const shop = {
      run: vi.fn(
        async (
          _req: unknown,
          _businessId: string,
          _perm: 'manage',
          cb: (t: Prisma.TransactionClient, m: BusinessMember) => Promise<unknown>,
        ) => ({ data: await cb(tx, { id: 'mem-1', businessId: 'biz-1' } as BusinessMember) }),
      ),
    } as unknown as ShopService;

    const service = new InventoryService(shop);
    const result = await service.adjust({} as never, 'biz-1', 'key-1', {
      variantId: 'var-1',
      delta: 5,
      reason: 'Cycle count',
    });

    expect(result.data).toEqual({
      variantId: 'var-1',
      warehouseId: 'wh-default',
      delta: 5,
    });
    expect(stockMovementCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          businessId: 'biz-1',
          variantId: 'var-1',
          warehouseId: 'wh-default',
          delta: 5,
          reason: 'Cycle count',
        }),
      }),
    );
  });

  it('throws NotFoundException when an explicit warehouseId does not exist', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      idempotencyCommand: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
      warehouse: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
    } as unknown as Prisma.TransactionClient;

    const shop = {
      run: vi.fn(
        async (
          _req: unknown,
          _businessId: string,
          _perm: 'manage',
          cb: (t: Prisma.TransactionClient, m: BusinessMember) => Promise<unknown>,
        ) => ({ data: await cb(tx, { id: 'mem-1', businessId: 'biz-1' } as BusinessMember) }),
      ),
    } as unknown as ShopService;

    const service = new InventoryService(shop);
    await expect(
      service.adjust({} as never, 'biz-1', 'key-2', {
        variantId: 'var-1',
        warehouseId: 'wh-missing',
        delta: -2,
        reason: 'Correction',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
