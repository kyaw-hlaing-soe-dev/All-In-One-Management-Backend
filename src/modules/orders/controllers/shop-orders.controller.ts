import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SessionAuthGuard, type SessionRequest } from '../../auth/index.js';
import { ShopService } from '../../memberships/index.js';
import { parse } from '../../../common/pipes/parse.js';
import { z } from 'zod';
import {
  getOrder,
  list,
  create,
  manual,
  transition,
} from '../services/shop-orders.js';
@Controller('api/v1/businesses/:businessId/orders')
@UseGuards(SessionAuthGuard)
export class ShopOrdersController {
  constructor(@Inject(ShopService) private shop: ShopService) {}
  @Get() list(@Param('businessId') id: string, @Req() req: SessionRequest) {
    return this.shop.run(req, id, 'manage', (tx) => list(tx, id));
  }
  @Get(':orderId') get(
    @Param('businessId') id: string,
    @Param('orderId') orderId: string,
    @Req() req: SessionRequest,
  ) {
    return this.shop.run(req, id, 'manage', (tx) =>
      getOrder(tx, id, parse(z.uuid(), orderId)),
    );
  }
  @Post() create(
    @Param('businessId') id: string,
    @Req() req: SessionRequest,
    @Body() body: unknown,
    @Headers('idempotency-key') key: string,
  ) {
    return this.shop.run(req, id, 'checkout', (tx, m) =>
      create(tx, m, parse(manual, body), parse(z.uuid(), key)),
    );
  }
  @Post(':orderId/:action')
  @HttpCode(200)
  update(
    @Param('businessId') id: string,
    @Param('orderId') orderId: string,
    @Param('action') action: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
  ) {
    const status = (
      {
        confirm: 'CONFIRMED',
        pack: 'PACKED',
        deliver: 'DELIVERED',
        cancel: 'CANCELLED',
      } as const
    )[parse(z.enum(['confirm', 'pack', 'deliver', 'cancel']), action)];
    const key = parse(
      z
        .string()
        .trim()
        .min(1)
        .max(128)
        .regex(/^[A-Za-z0-9._:-]+$/),
      rawKey,
    );
    return this.shop.run(req, id, 'manage', (tx, m) =>
      transition(tx, m, parse(z.uuid(), orderId), status, key),
    );
  }
}
