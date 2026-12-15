import type { Prisma } from '../../generated/prisma/client.js';
export async function lowStock(
  tx: Prisma.TransactionClient,
  businessId: string,
) {
  const rows = await tx.inventory.findMany({
    where: { businessId, available: { lte: tx.inventory.fields.reorder } },
    orderBy: [{ available: 'asc' }, { variantId: 'asc' }],
    take: 5,
    select: {
      available: true,
      variant: { select: { label: true, product: { select: { name: true } } } },
    },
  });
  return rows.map((r) => ({
    product: r.variant.product.name,
    variant: r.variant.label ?? undefined,
    remaining: r.available,
  }));
}
