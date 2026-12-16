import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { requireShopMember, type ShopIdentity } from '../memberships/index.js';
import { monthStart } from './ai-usage.policy.js';

@Injectable()
export class AiUsageService {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async read(identity: ShopIdentity, businessId: string, now = new Date()) {
    const month = monthStart(now);
    return this.db.$transaction(async (tx) => {
      await requireShopMember(tx, identity, businessId);
      const [limit, period] = await Promise.all([
        tx.aiUsageLimit.findUnique({ where: { businessId } }),
        tx.aiUsagePeriod.findUnique({
          where: { businessId_month: { businessId, month } },
        }),
      ]);
      const used = period?.requestsUsed ?? 0;
      const enabled = Boolean(limit?.enabled && limit.monthlyRequestLimit > 0);
      return {
        businessId,
        enabled,
        monthlyRequestLimit: limit?.monthlyRequestLimit ?? 0,
        requestsUsed: used,
        remaining: enabled
          ? Math.max(0, (limit?.monthlyRequestLimit ?? 0) - used)
          : 0,
        periodStartsAt: month.toISOString(),
        resetsAt: new Date(
          Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1),
        ).toISOString(),
      };
    });
  }
}
