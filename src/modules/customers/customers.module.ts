import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/index.js';
import { MembershipsModule } from '../memberships/index.js';
import { CustomersController } from './controllers/customers.controller.js';
import { CustomersExportService } from './services/customers-export.service.js';
import { CustomersService } from './services/customers.service.js';

@Module({
  imports: [AuthModule, MembershipsModule],
  controllers: [CustomersController],
  providers: [CustomersService, CustomersExportService],
})
export class CustomersModule {}
