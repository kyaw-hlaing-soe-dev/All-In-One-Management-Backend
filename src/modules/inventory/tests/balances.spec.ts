import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '../../../generated/prisma/client.js';
import { move, moveAcrossWarehouses } from '../balances.js';

function transaction(
  updateCount = 1,
  balances: {
    warehouseId: string;
    available: number;
    warehouse: { isDefault: boolean };
  }[] = [],
) {
  const updateMany = vi.fn().mockResolvedValue({ count: updateCount });
  const createMovement = vi.fn();
  const findMany = vi.fn().mockResolvedValue(balances);
  const tx = {
    warehouse: {
      findFirst: vi.fn(async ({ where }: { where: { id?: string } }) => ({
        id: where.id ?? 'warehouse-id',
      })),
    },
    productVariant: {
      findFirst: vi.fn().mockResolvedValue({ id: 'variant-id' }),
    },
    inventory: {
      upsert: vi.fn(),
      updateMany,
      findMany,
    },
    stockMovement: { create: createMovement },
  } as unknown as Prisma.TransactionClient;
  return { tx, updateMany, createMovement, findMany };
}

describe('inventory movement', () => {
  it('guards deductions and records movement in the selected warehouse', async () => {
    const { tx, updateMany, createMovement } = transaction();
    await move(
      tx,
      'business-id',
      'member-id',
      'variant-id',
      -4,
      'Correction',
      undefined,
      'warehouse-id',
    );

    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          available: { gte: 4 },
          warehouseId: 'warehouse-id',
        }),
        data: { available: { increment: -4 } },
      }),
    );
    expect(createMovement).toHaveBeenCalledWith({
      data: expect.objectContaining({
        businessId: 'business-id',
        variantId: 'variant-id',
        warehouseId: 'warehouse-id',
        delta: -4,
        reason: 'Correction',
      }),
    });
  });

  it('does not append a movement when a guarded update detects a shortage', async () => {
    const { tx, createMovement } = transaction(0);

    await expect(
      move(
        tx,
        'business-id',
        'member-id',
        'variant-id',
        -4,
        'Correction',
        undefined,
        'warehouse-id',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(createMovement).not.toHaveBeenCalled();
  });

  it('allocates from the default warehouse first in a stable order', async () => {
    const { tx, updateMany } = transaction(1, [
      { warehouseId: 'west', available: 2, warehouse: { isDefault: false } },
      { warehouseId: 'main', available: 2, warehouse: { isDefault: true } },
    ]);

    await moveAcrossWarehouses(
      tx,
      'business-id',
      'member-id',
      'variant-id',
      3,
      'Order confirmed',
      'order-id',
    );

    expect(updateMany.mock.calls.map(([args]) => args)).toEqual([
      expect.objectContaining({
        where: expect.objectContaining({ warehouseId: 'main' }),
        data: { available: { increment: -2 } },
      }),
      expect.objectContaining({
        where: expect.objectContaining({ warehouseId: 'west' }),
        data: { available: { increment: -1 } },
      }),
    ]);
  });

  it('rejects a shortage before writing any warehouse movement', async () => {
    const { tx, updateMany } = transaction(1, [
      { warehouseId: 'main', available: 2, warehouse: { isDefault: true } },
    ]);

    await expect(
      moveAcrossWarehouses(
        tx,
        'business-id',
        'member-id',
        'variant-id',
        3,
        'Order confirmed',
        'order-id',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(updateMany).not.toHaveBeenCalled();
  });
});
