import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/index.js';
import { MembershipsModule } from '../memberships/index.js';
import { ProfileController } from './profile.controller.js';
@Module({
  imports: [AuthModule, MembershipsModule],
  controllers: [ProfileController],
})
export class BusinessProfileModule {}
