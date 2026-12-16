import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { AiUsageModule } from '../ai-usage/index.js';
import { MarketingAnalystService } from './marketing-analyst.service.js';

@Module({
  imports: [PrismaModule, AiUsageModule],
  providers: [MarketingAnalystService],
  exports: [MarketingAnalystService],
})
export class MarketingAnalystModule {}
