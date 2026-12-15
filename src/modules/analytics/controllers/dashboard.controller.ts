import {
  BadRequestException,
  Catch,
  Controller,
  Get,
  Header,
  HttpException,
  Inject,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  UseFilters,
  UseGuards,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Response } from 'express';
import { SessionAuthGuard, type SessionRequest } from '../../auth/index.js';
import { DashboardService } from '../services/dashboard.service.js';
import { periods } from '../services/dashboard-period.js';

const failures: Record<number, [string, string]> = {
  400: ['INVALID_REQUEST', 'Invalid business ID or dashboard period.'],
  401: ['UNAUTHENTICATED', 'Sign in to view this dashboard.'],
  403: ['FORBIDDEN', 'Shop access denied.'],
  503: ['UNAVAILABLE', 'The dashboard is temporarily unavailable.'],
};
@Catch()
class DashboardErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const status = error instanceof HttpException ? error.getStatus() : 503;
    const [code, message] = failures[status] ?? failures[503];
    const requestId = randomUUID();
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .set('Cache-Control', 'private, no-store')
      .json({ error: { code, message, requestId } });
  }
}

@Controller('api/v1/businesses/:businessId/dashboard')
@UseGuards(SessionAuthGuard)
@UseFilters(DashboardErrors)
export class DashboardController {
  constructor(
    @Inject(DashboardService) private readonly dashboard: DashboardService,
  ) {}
  @Get()
  @Header('Cache-Control', 'private, no-store')
  async get(
    @Req() req: SessionRequest,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: Record<string, unknown>,
  ) {
    const period = periods.find((value) => value === (query.period ?? 'today'));
    if (!period || Object.keys(query).some((k) => k !== 'period'))
      throw new BadRequestException();
    return {
      data: await this.dashboard.read(req.subject, businessId, period),
      requestId: randomUUID(),
    };
  }
}
