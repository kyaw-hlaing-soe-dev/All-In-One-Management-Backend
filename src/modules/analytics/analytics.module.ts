import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { AuthModule } from '../auth/index.js';
import { DashboardController } from './controllers/dashboard.controller.js';
import { DashboardService } from './services/dashboard.service.js';
import { PerformanceController } from './controllers/performance.controller.js';
import { PerformanceService } from './services/performance.service.js';
@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [DashboardController, PerformanceController],
  providers: [DashboardService, PerformanceService],
})
export class AnalyticsModule {}
