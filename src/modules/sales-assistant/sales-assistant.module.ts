import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma.module.js';
import { AuthModule } from '../auth/index.js';
import { TelegramConfigurationController } from './controllers/telegram-configuration.controller.js';
import { TelegramWebhookController } from './controllers/telegram-webhook.controller.js';
import { TelegramConfigService } from './telegram-config.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [TelegramWebhookController, TelegramConfigurationController],
  providers: [TelegramConfigService],
  exports: [TelegramConfigService],
})
export class SalesAssistantModule {}
