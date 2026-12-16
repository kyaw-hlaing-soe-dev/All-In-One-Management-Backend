import {
  Body,
  ConflictException,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  NotFoundException,
  Patch,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { withIdempotency } from '../../common/idempotency.js';
import { parse } from '../../common/pipes/parse.js';
import { SessionAuthGuard, type SessionRequest } from '../auth/index.js';
import { ShopService } from '../memberships/index.js';
import { defaultWarehouse, move } from './balances.js';

const text = z.string().trim().min(1).max(180);
const units = z.int().min(0).max(10_000_000);
const key = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/);

@Controller('api/v1/businesses/:businessId/products')
@UseGuards(SessionAuthGuard)
export class CatalogController {
  constructor(@Inject(ShopService) private shop: ShopService) {}

  @Get()
  list(@Param('businessId') id: string, @Req() req: SessionRequest) {
    return this.shop.run(req, id, 'checkout', async (tx) =>
      (
        await tx.productVariant.findMany({
          where: { businessId: id },
          include: {
            inventory: { include: { warehouse: true } },
            product: { include: { category: true } },
          },
          orderBy: { sku: 'asc' },
        })
      ).map((variant) => ({
        id: variant.id,
        productId: variant.productId,
        sku: variant.sku,
        name: [variant.product.name, variant.label].filter(Boolean).join(' · '),
        price: variant.price.toString(),
        category: variant.product.category?.name ?? null,
        remaining: variant.inventory.reduce(
          (sum, balance) => sum + balance.available,
          0,
        ),
        reorder: variant.inventory.reduce(
          (sum, balance) => sum + balance.reorder,
          0,
        ),
        warehouses: variant.inventory.map((balance) => ({
          id: balance.warehouse.id,
          code: balance.warehouse.code,
          name: balance.warehouse.name,
          isDefault: balance.warehouse.isDefault,
          available: balance.available,
          reorder: balance.reorder,
        })),
      })),
    );
  }

  @Get('categories')
  categories(@Param('businessId') id: string, @Req() req: SessionRequest) {
    return this.shop.run(req, id, 'checkout', (tx) =>
      tx.productCategory.findMany({
        where: { businessId: id },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: { id: true, name: true, createdAt: true },
      }),
    );
  }

  @Post('categories')
  createCategory(
    @Param('businessId') id: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const input = parse(z.strictObject({ name: text }), body);
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, id, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product-category.create',
        commandKey,
        input,
        async () => {
          const categoryLock = `${id}:category:${input.name.toLowerCase()}`;
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${categoryLock}, 0))::text`;
          const duplicate = await tx.productCategory.findFirst({
            where: {
              businessId: id,
              name: { equals: input.name, mode: 'insensitive' },
            },
            select: { id: true },
          });
          if (duplicate) throw new ConflictException('Category already exists');
          return tx.productCategory.create({
            data: { businessId: id, name: input.name },
            select: { id: true, name: true, createdAt: true },
          });
        },
      ),
    );
  }

  @Post()
  create(
    @Param('businessId') id: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const input = parse(
      z.strictObject({
        sku: text,
        name: text,
        label: z.string().max(160).optional(),
        price: z.string().regex(/^\d{1,12}$/),
        stock: units,
        reorder: units,
        categoryId: z.uuid().optional(),
        warehouseId: z.uuid().optional(),
      }),
      body,
    );
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, id, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product.create',
        commandKey,
        input,
        async () => {
          if (input.categoryId) {
            const category = await tx.productCategory.findFirst({
              where: { businessId: id, id: input.categoryId },
              select: { id: true },
            });
            if (!category) throw new NotFoundException('Category not found');
          }
          const warehouse = input.warehouseId
            ? await tx.warehouse.findFirst({
                where: { businessId: id, id: input.warehouseId },
                select: { id: true },
              })
            : await defaultWarehouse(tx, id);
          if (!warehouse) throw new NotFoundException('Warehouse not found');
          const product = await tx.product.create({
            data: {
              businessId: id,
              name: input.name,
              categoryId: input.categoryId,
            },
          });
          const variant = await tx.productVariant.create({
            data: {
              businessId: id,
              productId: product.id,
              sku: input.sku,
              label: input.label,
              price: BigInt(input.price),
            },
          });
          const warehouses = await tx.warehouse.findMany({
            where: { businessId: id },
            select: { id: true },
          });
          await tx.inventory.createMany({
            data: warehouses.map((item) => ({
              businessId: id,
              variantId: variant.id,
              warehouseId: item.id,
              reorder: input.reorder,
            })),
          });
          if (input.stock)
            await move(
              tx,
              id,
              member.id,
              variant.id,
              input.stock,
              'Opening stock',
              undefined,
              warehouse.id,
            );
          return { id: variant.id, productId: product.id, sku: variant.sku };
        },
      ),
    );
  }

  @Post(':productId/variants')
  createVariant(
    @Param('businessId') id: string,
    @Param('productId') rawProductId: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const productId = parse(z.uuid(), rawProductId);
    const input = parse(
      z.strictObject({
        sku: text,
        label: z.string().max(160).optional(),
        price: z.string().regex(/^\d{1,12}$/),
        stock: units,
        reorder: units,
        warehouseId: z.uuid().optional(),
      }),
      body,
    );
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, id, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product-variant.create',
        commandKey,
        { productId, ...input },
        async () => {
          const product = await tx.product.findFirst({
            where: { businessId: id, id: productId },
            select: { id: true },
          });
          if (!product) throw new NotFoundException('Product not found');
          const warehouse = input.warehouseId
            ? await tx.warehouse.findFirst({
                where: { businessId: id, id: input.warehouseId },
                select: { id: true },
              })
            : await defaultWarehouse(tx, id);
          if (!warehouse) throw new NotFoundException('Warehouse not found');
          const variant = await tx.productVariant.create({
            data: {
              businessId: id,
              productId: product.id,
              sku: input.sku,
              label: input.label,
              price: BigInt(input.price),
            },
          });
          const warehouses = await tx.warehouse.findMany({
            where: { businessId: id },
            select: { id: true },
          });
          await tx.inventory.createMany({
            data: warehouses.map((item) => ({
              businessId: id,
              variantId: variant.id,
              warehouseId: item.id,
              reorder: input.reorder,
            })),
          });
          if (input.stock)
            await move(
              tx,
              id,
              member.id,
              variant.id,
              input.stock,
              'Opening stock',
              undefined,
              warehouse.id,
            );
          return { id: variant.id, productId: product.id, sku: variant.sku };
        },
      ),
    );
  }

  @Patch(':productId')
  updateProduct(
    @Param('businessId') id: string,
    @Param('productId') rawProductId: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const productId = parse(z.uuid(), rawProductId);
    const input = parse(
      z
        .strictObject({
          name: text.optional(),
          categoryId: z.uuid().nullable().optional(),
        })
        .refine((value) => Object.keys(value).length > 0),
      body,
    );
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, id, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product.update',
        commandKey,
        { productId, ...input },
        async () => {
          const existing = await tx.product.findFirst({
            where: { businessId: id, id: productId },
            select: { id: true },
          });
          if (!existing) throw new NotFoundException('Product not found');
          if (input.categoryId) {
            const category = await tx.productCategory.findFirst({
              where: { businessId: id, id: input.categoryId },
              select: { id: true },
            });
            if (!category) throw new NotFoundException('Category not found');
          }
          return tx.product.update({
            where: { businessId_id: { businessId: id, id: productId } },
            data: input,
            select: { id: true, name: true, categoryId: true },
          });
        },
      ),
    );
  }

  @Patch(':productId/variants/:variantId')
  updateVariant(
    @Param('businessId') id: string,
    @Param('productId') rawProductId: string,
    @Param('variantId') rawVariantId: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const productId = parse(z.uuid(), rawProductId);
    const variantId = parse(z.uuid(), rawVariantId);
    const input = parse(
      z
        .strictObject({
          sku: text.optional(),
          label: z.string().max(160).nullable().optional(),
          price: z
            .string()
            .regex(/^\d{1,12}$/)
            .optional(),
        })
        .refine((value) => Object.keys(value).length > 0),
      body,
    );
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, id, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product-variant.update',
        commandKey,
        { productId, variantId, ...input },
        async () => {
          const existing = await tx.productVariant.findFirst({
            where: { businessId: id, id: variantId, productId },
            select: { id: true },
          });
          if (!existing)
            throw new NotFoundException('Product variant not found');
          return tx.productVariant
            .update({
              where: { businessId_id: { businessId: id, id: variantId } },
              data: {
                sku: input.sku,
                label: input.label,
                price:
                  input.price === undefined ? undefined : BigInt(input.price),
              },
              select: {
                id: true,
                productId: true,
                sku: true,
                label: true,
                price: true,
              },
            })
            .then((variant) => ({
              ...variant,
              price: variant.price.toString(),
            }));
        },
      ),
    );
  }

  @Post(':variantId/adjustments')
  @HttpCode(200)
  adjust(
    @Param('businessId') id: string,
    @Param('variantId') rawVariantId: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const variantId = parse(z.uuid(), rawVariantId);
    const input = parse(
      z.strictObject({
        delta: z
          .int()
          .min(-10_000_000)
          .max(10_000_000)
          .refine((value) => value !== 0),
        reason: text,
        warehouseId: z.uuid().optional(),
      }),
      body,
    );
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, id, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'inventory.adjust',
        commandKey,
        { variantId, ...input },
        async () => {
          await move(
            tx,
            id,
            member.id,
            variantId,
            input.delta,
            input.reason,
            undefined,
            input.warehouseId,
          );
          return { id: variantId, delta: input.delta };
        },
      ),
    );
  }
}
