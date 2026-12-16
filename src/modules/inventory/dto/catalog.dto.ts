import { z } from 'zod';

const text = z.string().trim().min(1).max(180);
const units = z.int().min(0).max(10_000_000);
const priceString = z.string().regex(/^\d{1,12}$/);

export const createCategorySchema = z.strictObject({ name: text });
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const createVariantSchema = z.strictObject({
  sku: text,
  label: z.string().max(160).optional(),
  price: priceString,
  stock: units,
  reorder: units,
  warehouseId: z.uuid().optional(),
});
export type CreateVariantInput = z.infer<typeof createVariantSchema>;

export const createProductSchema = createVariantSchema.extend({
  name: text,
  categoryId: z.uuid().optional(),
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = z
  .strictObject({
    name: text.optional(),
    categoryId: z.uuid().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const updateVariantSchema = z
  .strictObject({
    sku: text.optional(),
    label: z.string().max(160).nullable().optional(),
    price: priceString.optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
export type UpdateVariantInput = z.infer<typeof updateVariantSchema>;

export const adjustVariantStockSchema = z.strictObject({
  delta: z
    .int()
    .min(-10_000_000)
    .max(10_000_000)
    .refine((value) => value !== 0),
  reason: text,
  warehouseId: z.uuid().optional(),
});
export type AdjustVariantStockInput = z.infer<typeof adjustVariantStockSchema>;
