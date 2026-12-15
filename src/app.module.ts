import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './modules/auth/index.js';
import { UsersModule } from './modules/users/index.js';
import { BusinessProfileModule } from './modules/business-profile/index.js';
import { ProductsModule } from './modules/products/index.js';
import { InventoryModule } from './modules/inventory/index.js';
import { OrdersModule } from './modules/orders/index.js';
import { SalesAssistantModule } from './modules/sales-assistant/index.js';
import { NotificationsModule } from './modules/notifications/index.js';
import { AnalyticsModule } from './modules/analytics/index.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    AuthModule,
    UsersModule,
    BusinessProfileModule,
    ProductsModule,
    InventoryModule,
    OrdersModule,
    SalesAssistantModule,
    NotificationsModule,
    AnalyticsModule,
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'all-in-one-management-backend',
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
