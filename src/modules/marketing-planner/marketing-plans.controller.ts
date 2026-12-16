import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client.js';
import { SessionAuthGuard, type SessionRequest } from '../auth/index.js';
import { MarketingPlansService } from './marketing-plans.service.js';

const evidenceSchema = z.object({
  source: z.literal('USER_SUBMITTED'),
  sourceId: z.string().max(200).optional(),
  sourceUrl: z
    .url({ protocol: /^https$/ })
    .max(2048)
    .optional(),
  title: z.string().max(300).optional(),
  observedAt: z.iso.datetime().optional(),
  confidence: z.number().min(0).max(1).optional(),
  metrics: z.record(z.string(), z.unknown()).optional(),
});
const planSchema = z
  .object({
    title: z.string().trim().min(1).max(180),
    payload: z.record(z.string(), z.unknown()),
    evidence: z.array(evidenceSchema).max(100).optional(),
  })
  .strict();

function parsePlan(body: unknown) {
  const parsed = planSchema.safeParse(body);
  if (!parsed.success) throw new BadRequestException('Invalid marketing plan.');
  return JSON.parse(JSON.stringify(parsed.data)) as {
    title: string;
    payload: Prisma.InputJsonValue;
    evidence?: Prisma.InputJsonValue;
  };
}

@Controller('api/v1/businesses/:businessId/marketing-planner/plans')
@UseGuards(SessionAuthGuard)
export class MarketingPlansController {
  constructor(
    @Inject(MarketingPlansService)
    private readonly plans: MarketingPlansService,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  list(
    @Req() req: SessionRequest,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ) {
    return this.plans.list(req, businessId).then((data) => ({ data }));
  }

  @Post()
  @HttpCode(201)
  @Header('Cache-Control', 'private, no-store')
  create(
    @Req() req: SessionRequest,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() body: unknown,
  ) {
    return this.plans
      .create(req, businessId, parsePlan(body))
      .then((data) => ({ data }));
  }

  @Patch(':planId')
  @Header('Cache-Control', 'private, no-store')
  update(
    @Req() req: SessionRequest,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Param('planId', ParseUUIDPipe) planId: string,
    @Body() body: unknown,
  ) {
    return this.plans
      .update(req, businessId, planId, parsePlan(body))
      .then((data) => ({ data }));
  }

  @Delete(':planId')
  @HttpCode(204)
  delete(
    @Req() req: SessionRequest,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Param('planId', ParseUUIDPipe) planId: string,
  ) {
    return this.plans.delete(req, businessId, planId);
  }
}
