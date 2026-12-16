import {
  Body,
  ConflictException,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { withIdempotency } from '../../../common/idempotency.js';
import { parse } from '../../../common/pipes/parse.js';
import { SessionAuthGuard, type SessionRequest } from '../../auth/index.js';
import { ShopService } from '../../memberships/index.js';
import { defaultWarehouse, move } from '../balances.js';

const key = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/);
const label = z.string().trim().min(1).max(120);

@Controller('api/v1/businesses/:businessId')
@UseGuards(SessionAuthGuard)
export class InventoryController {
  constructor(@Inject(ShopService) private shop: ShopService) {}

  @Get('inventory')
  list(
    @Param('businessId') businessId: string,
    @Req() req: SessionRequest,
    @Query('variantId') variantId?: string,
    @Query('warehouseId') warehouseId?: string,
  ) {
    const filter = parse(
      z.object({
        variantId: z.uuid().optional(),
        warehouseId: z.uuid().optional(),
      }),
      { variantId, warehouseId },
    );
    return this.shop.run(req, businessId, 'checkout', async (tx) => {
      const rows = await tx.inventory.findMany({
        where: {
          businessId,
          ...(filter.variantId ? { variantId: filter.variantId } : {}),
          ...(filter.warehouseId ? { warehouseId: filter.warehouseId } : {}),
        },
        include: {
          variant: { include: { product: { include: { category: true } } } },
          warehouse: true,
        },
        orderBy: [{ variantId: 'asc' }, { warehouseId: 'asc' }],
      });
      return rows.map((row) => ({
        variantId: row.variantId,
        productId: row.variant.productId,
        sku: row.variant.sku,
        name: [row.variant.product.name, row.variant.label]
          .filter(Boolean)
          .join(' · '),
        category: row.variant.product.category?.name ?? null,
        price: row.variant.price.toString(),
        warehouse: {
          id: row.warehouse.id,
          code: row.warehouse.code,
          name: row.warehouse.name,
          isDefault: row.warehouse.isDefault,
        },
        available: row.available,
        reorder: row.reorder,
      }));
    });
  }

  @Get('inventory/movements')
  movements(
    @Param('businessId') businessId: string,
    @Req() req: SessionRequest,
    @Query('variantId') variantId?: string,
    @Query('warehouseId') warehouseId?: string,
  ) {
    const filter = parse(
      z.object({
        variantId: z.uuid().optional(),
        warehouseId: z.uuid().optional(),
      }),
      { variantId, warehouseId },
    );
    return this.shop.run(req, businessId, 'checkout', async (tx) => {
      const rows = await tx.stockMovement.findMany({
        where: {
          businessId,
          ...(filter.variantId ? { variantId: filter.variantId } : {}),
          ...(filter.warehouseId ? { warehouseId: filter.warehouseId } : {}),
        },
        include: {
          inventory: {
            include: {
              warehouse: true,
              variant: { include: { product: true } },
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 200,
      });
      return rows.map((row) => ({
        id: row.id,
        variantId: row.variantId,
        sku: row.inventory.variant.sku,
        productName: row.inventory.variant.product.name,
        warehouseId: row.warehouseId,
        warehouseName: row.inventory.warehouse.name,
        orderId: row.orderId,
        reversalOfId: row.reversalOfId,
        delta: row.delta,
        reason: row.reason,
        createdAt: row.createdAt,
      }));
    });
  }

  @Get('warehouses')
  warehouses(
    @Param('businessId') businessId: string,
    @Req() req: SessionRequest,
  ) {
    return this.shop.run(req, businessId, 'checkout', async (tx) => {
      await defaultWarehouse(tx, businessId);
      return tx.warehouse.findMany({
        where: { businessId },
        orderBy: [{ isDefault: 'desc' }, { name: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          code: true,
          name: true,
          isDefault: true,
          createdAt: true,
        },
      });
    });
  }

  @Post('warehouses')
  createWarehouse(
    @Param('businessId') businessId: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const input = parse(
      z.strictObject({ code: label.max(24), name: label }),
      body,
    );
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, businessId, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'warehouse.create',
        commandKey,
        input,
        async () => {
          const code = input.code.toUpperCase();
          const existing = await tx.warehouse.findFirst({
            where: { businessId, code: { equals: code, mode: 'insensitive' } },
          });
          if (existing)
            throw new ConflictException('Warehouse code already exists');
          const hasDefault = await tx.warehouse.findFirst({
            where: { businessId, isDefault: true },
            select: { id: true },
          });
          const warehouse = await tx.warehouse.create({
            data: {
              businessId,
              code,
              name: input.name,
              isDefault: !hasDefault,
            },
            select: { id: true, code: true, name: true, isDefault: true },
          });
          const variants = await tx.productVariant.findMany({
            where: { businessId },
            select: { id: true },
          });
          if (variants.length) {
            await tx.inventory.createMany({
              data: variants.map((variant) => ({
                businessId,
                variantId: variant.id,
                warehouseId: warehouse.id,
              })),
            });
          }
          return warehouse;
        },
      ),
    );
  }

  @Post('inventory/adjustments')
  @HttpCode(200)
  adjust(
    @Param('businessId') businessId: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const input = parse(
      z.strictObject({
        variantId: z.uuid(),
        warehouseId: z.uuid().optional(),
        delta: z
          .int()
          .min(-10_000_000)
          .max(10_000_000)
          .refine((value) => value !== 0),
        reason: label.max(180),
      }),
      body,
    );
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, businessId, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'inventory.adjust',
        commandKey,
        input,
        async () => {
          const warehouse = input.warehouseId
            ? await tx.warehouse.findFirst({
                where: { businessId, id: input.warehouseId },
                select: { id: true },
              })
            : await defaultWarehouse(tx, businessId);
          if (!warehouse) throw new NotFoundException('Warehouse not found');
          await move(
            tx,
            businessId,
            member.id,
            input.variantId,
            input.delta,
            input.reason,
            undefined,
            warehouse.id,
          );
          return {
            variantId: input.variantId,
            warehouseId: warehouse.id,
            delta: input.delta,
          };
        },
      ),
    );
  }
}
