import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/index.js';
import { AdminController } from './controllers/admin.controller.js';
import { PlatformAdminGuard } from './guards/platform-admin.guard.js';
import { AdminRepositoryModule } from './repositories/repository.module.js';
import { AdminService } from './services/admin.service.js';

@Module({
  imports: [AuthModule, AdminRepositoryModule],
  controllers: [AdminController],
  providers: [AdminService, PlatformAdminGuard],
})
export class AdminModule {}
