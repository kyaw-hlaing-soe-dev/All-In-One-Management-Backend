import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Inject,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SessionAuthGuard, type SessionRequest } from '../../auth/index.js';
import {
  performancePeriods,
  type PerformancePeriodKey,
} from '../services/performance-period.js';
import { PerformanceService } from '../services/performance.service.js';

@Controller('api/v1/businesses/:businessId/performance')
@UseGuards(SessionAuthGuard)
export class PerformanceController {
  constructor(
    @Inject(PerformanceService)
    private readonly performance: PerformanceService,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  async get(
    @Req() req: SessionRequest,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: Record<string, unknown>,
  ) {
    const period = query.period ?? 'week';
    if (
      typeof period !== 'string' ||
      !performancePeriods.includes(period as PerformancePeriodKey) ||
      Object.keys(query).some((key) => key !== 'period')
    )
      throw new BadRequestException('Invalid performance period.');
    return {
      data: await this.performance.read(
        req,
        businessId,
        period as PerformancePeriodKey,
      ),
    };
  }
}
