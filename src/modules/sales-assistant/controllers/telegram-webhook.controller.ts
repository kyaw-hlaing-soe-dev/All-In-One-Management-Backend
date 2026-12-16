import {
  Controller,
  Headers,
  HttpCode,
  Inject,
  Post,
  Body,
  UnauthorizedException,
} from '@nestjs/common';
import {
  TelegramConfigService,
  telegramWebhookSecretMatches,
} from '../telegram-config.service.js';

@Controller('api/v1/sales-assistant')
export class TelegramWebhookController {
  constructor(
    @Inject(TelegramConfigService)
    private readonly config: TelegramConfigService,
  ) {}

  @Post('webhook')
  @HttpCode(202)
  async receive(
    @Headers('x-telegram-bot-api-secret-token') secret: string | undefined,
    @Body() body: unknown,
  ) {
    if (
      !telegramWebhookSecretMatches(process.env.TELEGRAM_WEBHOOK_SECRET, secret)
    )
      throw new UnauthorizedException('Invalid webhook secret.');
    return { data: await this.config.receiveWebhook(body) };
  }
}
