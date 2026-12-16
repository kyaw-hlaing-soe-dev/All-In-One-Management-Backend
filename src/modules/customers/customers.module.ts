import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/index.js';
import { MembershipsModule } from '../memberships/index.js';
import { CustomersController } from './customers.controller.js';
@Module({
  imports: [AuthModule, MembershipsModule],
  controllers: [CustomersController],
})
export class CustomersModule {}
