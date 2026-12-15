export const periods = ['today', 'week', 'month'] as const;
export type Period = (typeof periods)[number];

// Modern Yangon business dates have a fixed UTC+06:30 offset.
export function periodStart(period: Period, now: Date) {
  const offset = 390 * 60_000;
  const local = new Date(now.getTime() + offset);
  local.setUTCHours(0, 0, 0, 0);
  if (period === 'week') local.setUTCDate(local.getUTCDate() - 6);
  if (period === 'month') local.setUTCDate(1);
  return new Date(local.getTime() - offset);
}
