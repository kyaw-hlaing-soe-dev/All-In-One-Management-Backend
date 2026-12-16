import { Inject, Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { AiJobsService } from '../ai-usage/index.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { requireShopMember, type ShopIdentity } from '../memberships/index.js';

@Injectable()
export class MarketingPlannerService {
  constructor(
    @Inject(PrismaService) private readonly db: PrismaService,
    @Inject(AiJobsService) private readonly jobs: AiJobsService,
  ) {}

  async queueGeneration(
    identity: ShopIdentity,
    businessId: string,
    request: Prisma.InputJsonValue,
  ) {
    const member = await this.db.$transaction((tx) =>
      requireShopMember(tx, identity, businessId),
    );
    return this.jobs.enqueue({
      businessId,
      requestedBy: member.id,
      feature: 'MARKETING_PLANNER',
      request,
    });
  }
}
