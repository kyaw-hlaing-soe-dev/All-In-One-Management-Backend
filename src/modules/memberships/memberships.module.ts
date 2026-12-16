import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { AuthModule } from '../auth/index.js';
import { ShopService } from './shop.service.js';
import { WorkspaceController } from './workspace.controller.js';
import { WorkspaceRepository } from './repositories/workspace.repository.js';
import { MembersService } from './services/members.service.js';
import { WorkspaceService } from './services/workspace.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [ShopService, WorkspaceRepository, WorkspaceService, MembersService],
  exports: [ShopService, WorkspaceService],
  controllers: [WorkspaceController],
})
export class MembershipsModule {}
