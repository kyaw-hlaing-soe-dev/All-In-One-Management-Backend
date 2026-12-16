import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/index.js';
import { MembershipsModule } from '../memberships/index.js';
import { CatalogController } from './inventory.controller.js';
import { InventoryController } from './controllers/inventory.controller.js';
@Module({
  imports: [AuthModule, MembershipsModule],
  controllers: [CatalogController, InventoryController],
})
export class InventoryModule {}
