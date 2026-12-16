import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { AiUsageModule } from '../ai-usage/index.js';
import { AuthModule } from '../auth/index.js';
import { MarketingPlansController } from './marketing-plans.controller.js';
import { MarketingPlansService } from './marketing-plans.service.js';
import { MarketingPlannerService } from './marketing-planner.service.js';

@Module({
  imports: [PrismaModule, AuthModule, AiUsageModule],
  controllers: [MarketingPlansController],
  providers: [MarketingPlansService, MarketingPlannerService],
  exports: [MarketingPlansService, MarketingPlannerService],
})
export class MarketingPlannerModule {}
