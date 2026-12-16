import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../infrastructure/database/prisma.module.js';
import { AdminRepository } from './admin.repository.js';

@Module({
  imports: [PrismaModule],
  providers: [AdminRepository],
  exports: [AdminRepository],
})
export class AdminRepositoryModule {}
