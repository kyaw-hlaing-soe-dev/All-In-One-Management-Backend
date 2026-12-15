import type { Prisma } from '../../generated/prisma/client.js';
export function countNewCustomers(
  tx: Prisma.TransactionClient,
  businessId: string,
  start: Date,
  now: Date,
) {
  return tx.customer.count({
    where: { businessId, createdAt: { gte: start, lte: now } },
  });
}
