import type { PerformancePeriod } from '../../../generated/prisma/client.js';

export const performancePeriods = ['today', 'week', 'days30', 'month'] as const;
export type PerformancePeriodKey = (typeof performancePeriods)[number];

export const performancePeriodMap: Record<
  PerformancePeriodKey,
  PerformancePeriod
> = {
  today: 'TODAY',
  week: 'WEEK',
  days30: 'DAYS30',
  month: 'MONTH',
};
