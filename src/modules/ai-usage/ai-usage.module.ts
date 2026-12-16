import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { AiJobsService } from './ai-jobs.service.js';
import { AiUsageService } from './ai-usage.service.js';

@Module({
  imports: [PrismaModule],
  providers: [AiJobsService, AiUsageService],
  exports: [AiJobsService, AiUsageService],
})
export class AiUsageModule {}
