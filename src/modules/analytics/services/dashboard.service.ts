import type { DashboardResponse } from '../dto/dashboard-response.dto.js';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service.js';
import { requireShopRole, type ShopIdentity } from '../../memberships/index.js';
import { countNewCustomers } from '../../customers/index.js';
import { orderSummary, attention, recentOrders } from '../../orders/index.js';
import { lowStock } from '../../inventory/index.js';
import { periodStart, type Period } from './dashboard-period.js';

@Injectable()
export class DashboardService {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}
  read(subject: ShopIdentity, businessId: string, period: Period) {
    return this.db.$transaction<DashboardResponse>(
      async (tx) => {
        const staff =
          (await requireShopRole(tx, subject, businessId)) === 'STAFF';
        const now = new Date();
        const start = periodStart(period, now);
        const summary = await orderSummary(tx, businessId, start, now, staff);
        const customers = staff
          ? null
          : await countNewCustomers(tx, businessId, start, now);
        return {
          period,
          timezone: 'Asia/Yangon',
          currency: 'MMK',
          generatedAt: now.toISOString(),
          summary: { ...summary, customers },
          tasks: await attention(tx, businessId),
          stock: await lowStock(tx, businessId),
          orders: await recentOrders(tx, businessId, staff),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
}
