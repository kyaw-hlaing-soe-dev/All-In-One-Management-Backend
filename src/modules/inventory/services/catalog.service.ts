import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { withIdempotency } from '../../../common/idempotency.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { SessionRequest } from '../../auth/index.js';
import { ShopService } from '../../memberships/index.js';
import { defaultWarehouse, move } from '../balances.js';
import type {
  AdjustVariantStockInput,
  CreateCategoryInput,
  CreateProductInput,
  CreateVariantInput,
  UpdateProductInput,
  UpdateVariantInput,
} from '../dto/catalog.dto.js';

@Injectable()
export class CatalogService {
  constructor(@Inject(ShopService) private readonly shop: ShopService) {}

  list(req: SessionRequest, businessId: string) {
    return this.shop.run(req, businessId, 'checkout', async (tx) =>
      (
        await tx.productVariant.findMany({
          where: { businessId },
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

  categories(req: SessionRequest, businessId: string) {
    return this.shop.run(req, businessId, 'checkout', (tx) =>
      tx.productCategory.findMany({
        where: { businessId },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: { id: true, name: true, createdAt: true },
      }),
    );
  }

  createCategory(
    req: SessionRequest,
    businessId: string,
    commandKey: string,
    input: CreateCategoryInput,
  ) {
    return this.shop.run(req, businessId, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product-category.create',
        commandKey,
        input,
        async () => {
          const categoryLock = `${businessId}:category:${input.name.toLowerCase()}`;
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${categoryLock}, 0))::text`;
          const duplicate = await tx.productCategory.findFirst({
            where: {
              businessId,
              name: { equals: input.name, mode: 'insensitive' },
            },
            select: { id: true },
          });
          if (duplicate) throw new ConflictException('Category already exists');
          return tx.productCategory.create({
            data: { businessId, name: input.name },
            select: { id: true, name: true, createdAt: true },
          });
        },
      ),
    );
  }

  createProduct(
    req: SessionRequest,
    businessId: string,
    commandKey: string,
    input: CreateProductInput,
  ) {
    return this.shop.run(req, businessId, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product.create',
        commandKey,
        input,
        async () => {
          if (input.categoryId) {
            const category = await tx.productCategory.findFirst({
              where: { businessId, id: input.categoryId },
              select: { id: true },
            });
            if (!category) throw new NotFoundException('Category not found');
          }
          const product = await tx.product.create({
            data: {
              businessId,
              name: input.name,
              categoryId: input.categoryId,
            },
          });
          return this.createVariantWithInventory(
            tx,
            businessId,
            member.id,
            product.id,
            input,
          );
        },
      ),
    );
  }

  createVariant(
    req: SessionRequest,
    businessId: string,
    productId: string,
    commandKey: string,
    input: CreateVariantInput,
  ) {
    return this.shop.run(req, businessId, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product-variant.create',
        commandKey,
        { productId, ...input },
        async () => {
          const product = await tx.product.findFirst({
            where: { businessId, id: productId },
            select: { id: true },
          });
          if (!product) throw new NotFoundException('Product not found');
          return this.createVariantWithInventory(
            tx,
            businessId,
            member.id,
            product.id,
            input,
          );
        },
      ),
    );
  }

  updateProduct(
    req: SessionRequest,
    businessId: string,
    productId: string,
    commandKey: string,
    input: UpdateProductInput,
  ) {
    return this.shop.run(req, businessId, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product.update',
        commandKey,
        { productId, ...input },
        async () => {
          const existing = await tx.product.findFirst({
            where: { businessId, id: productId },
            select: { id: true },
          });
          if (!existing) throw new NotFoundException('Product not found');
          if (input.categoryId) {
            const category = await tx.productCategory.findFirst({
              where: { businessId, id: input.categoryId },
              select: { id: true },
            });
            if (!category) throw new NotFoundException('Category not found');
          }
          return tx.product.update({
            where: { businessId_id: { businessId, id: productId } },
            data: input,
            select: { id: true, name: true, categoryId: true },
          });
        },
      ),
    );
  }

  updateVariant(
    req: SessionRequest,
    businessId: string,
    productId: string,
    variantId: string,
    commandKey: string,
    input: UpdateVariantInput,
  ) {
    return this.shop.run(req, businessId, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'product-variant.update',
        commandKey,
        { productId, variantId, ...input },
        async () => {
          const existing = await tx.productVariant.findFirst({
            where: { businessId, id: variantId, productId },
            select: { id: true },
          });
          if (!existing) {
            throw new NotFoundException('Product variant not found');
          }
          const variant = await tx.productVariant.update({
            where: { businessId_id: { businessId, id: variantId } },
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
          });
          return {
            ...variant,
            price: variant.price.toString(),
          };
        },
      ),
    );
  }

  adjustVariantStock(
    req: SessionRequest,
    businessId: string,
    variantId: string,
    commandKey: string,
    input: AdjustVariantStockInput,
  ) {
    return this.shop.run(req, businessId, 'manage', async (tx, member) =>
      withIdempotency(
        tx,
        member,
        'inventory.adjust',
        commandKey,
        { variantId, ...input },
        async () => {
          await move(
            tx,
            businessId,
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

  private async createVariantWithInventory(
    tx: Prisma.TransactionClient,
    businessId: string,
    memberId: string,
    productId: string,
    input: CreateVariantInput,
  ) {
    const warehouse = input.warehouseId
      ? await tx.warehouse.findFirst({
          where: { businessId, id: input.warehouseId },
          select: { id: true },
        })
      : await defaultWarehouse(tx, businessId);
    if (!warehouse) throw new NotFoundException('Warehouse not found');

    const variant = await tx.productVariant.create({
      data: {
        businessId,
        productId,
        sku: input.sku,
        label: input.label,
        price: BigInt(input.price),
      },
    });
    const warehouses = await tx.warehouse.findMany({
      where: { businessId },
      select: { id: true },
    });
    await tx.inventory.createMany({
      data: warehouses.map((item) => ({
        businessId,
        variantId: variant.id,
        warehouseId: item.id,
        reorder: input.reorder,
      })),
    });
    if (input.stock) {
      await move(
        tx,
        businessId,
        memberId,
        variant.id,
        input.stock,
        'Opening stock',
        undefined,
        warehouse.id,
      );
    }
    return { id: variant.id, productId, sku: variant.sku };
  }
}
