import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { DatabaseReadiness } from './health.service.js';

@Injectable()
export class PrismaReadinessAdapter implements DatabaseReadiness {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async check() {
    await this.db.$queryRaw`SELECT 1`;
  }
}
