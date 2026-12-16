import { z } from 'zod';

const label = z.string().trim().min(1).max(120);

export const inventoryFilterSchema = z.object({
  variantId: z.uuid().optional(),
  warehouseId: z.uuid().optional(),
});
export type InventoryFilter = z.infer<typeof inventoryFilterSchema>;

export const createWarehouseSchema = z.strictObject({
  code: label.max(24),
  name: label,
});
export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;

export const adjustInventorySchema = z.strictObject({
  variantId: z.uuid(),
  warehouseId: z.uuid().optional(),
  delta: z
    .int()
    .min(-10_000_000)
    .max(10_000_000)
    .refine((value) => value !== 0),
  reason: label.max(180),
});
export type AdjustInventoryInput = z.infer<typeof adjustInventorySchema>;
