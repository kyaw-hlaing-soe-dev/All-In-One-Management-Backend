import { z } from 'zod';
import { paginationQuerySchema } from '../../../common/dto/pagination.dto.js';

const customerName = z.string().trim().min(1).max(180);
const customerPhone = z.string().trim().min(5).max(30);

export const customerListQuerySchema = paginationQuerySchema;
export type CustomerListQuery = z.infer<typeof customerListQuerySchema>;

export const createCustomerSchema = z.strictObject({
  name: customerName,
  phone: customerPhone.optional(),
  address: z.string().trim().max(500).optional(),
});
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

export const updateCustomerSchema = z
  .strictObject({
    name: customerName.optional(),
    phone: customerPhone.nullable().optional(),
    address: z.string().trim().max(500).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
