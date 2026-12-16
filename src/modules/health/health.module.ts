import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { HealthController } from './health.controller.js';
import { DATABASE_READINESS, HealthService } from './health.service.js';
import { PrismaReadinessAdapter } from './prisma-readiness.adapter.js';

@Module({
  imports: [PrismaModule],
  controllers: [HealthController],
  providers: [
    HealthService,
    PrismaReadinessAdapter,
    {
      provide: DATABASE_READINESS,
      useExisting: PrismaReadinessAdapter,
    },
  ],
})
export class HealthModule {}
