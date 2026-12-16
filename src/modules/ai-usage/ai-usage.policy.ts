import { ForbiddenException, HttpException, HttpStatus } from '@nestjs/common';

export function assertAiUsageAllowed(
  limit: { enabled: boolean; monthlyRequestLimit: number } | null,
  requestsUsed: number,
) {
  if (!limit?.enabled || limit.monthlyRequestLimit <= 0)
    throw new ForbiddenException('AI usage is not enabled for this business.');
  if (requestsUsed >= limit.monthlyRequestLimit)
    throw new HttpException(
      'The monthly AI request limit was reached.',
      HttpStatus.TOO_MANY_REQUESTS,
    );
}

export function monthStart(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}
