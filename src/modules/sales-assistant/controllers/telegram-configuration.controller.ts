import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { SessionAuthGuard, type SessionRequest } from '../../auth/index.js';
import { TelegramConfigService } from '../telegram-config.service.js';

const updateSchema = z.object({ enabled: z.boolean() }).strict();

@Controller('api/v1/businesses/:businessId/sales-assistant/configuration')
@UseGuards(SessionAuthGuard)
export class TelegramConfigurationController {
  constructor(
    @Inject(TelegramConfigService)
    private readonly config: TelegramConfigService,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  async get(
    @Req() req: SessionRequest,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ) {
    return { data: await this.config.configuration(req, businessId) };
  }

  @Patch()
  @Header('Cache-Control', 'private, no-store')
  async update(
    @Req() req: SessionRequest,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() body: unknown,
  ) {
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success)
      throw new BadRequestException('Invalid Telegram configuration.');
    return {
      data: await this.config.update(req, businessId, parsed.data.enabled),
    };
  }
}
