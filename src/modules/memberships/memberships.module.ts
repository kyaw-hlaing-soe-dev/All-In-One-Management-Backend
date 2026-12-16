import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { AuthModule } from '../auth/index.js';
import { WorkspaceController } from './workspace.controller.js';
@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [WorkspaceController],
})
export class MembershipsModule {}
