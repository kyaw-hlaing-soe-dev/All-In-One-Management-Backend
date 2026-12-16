import { z } from 'zod';

const quota = z.number().int().min(0).max(10_000_000);

export const platformSettingsSchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  language: z.enum(['my', 'en']),
  currency: z.literal('MMK'),
  timezone: z.literal('Asia/Yangon'),
  registration: z.boolean(),
  defaultActive: z.boolean(),
  defaults: z.strictObject({
    monthly: quota,
    analyst: quota,
    planner: quota,
    assistant: quota,
    enabled: z.boolean(),
  }),
  analyst: z.boolean(),
  planner: z.boolean(),
  assistant: z.boolean(),
});

export type PlatformSettings = z.infer<typeof platformSettingsSchema>;

export const defaultPlatformSettings: PlatformSettings = {
  name: 'Ordexa',
  language: 'my',
  currency: 'MMK',
  timezone: 'Asia/Yangon',
  registration: true,
  defaultActive: true,
  defaults: {
    monthly: 500,
    analyst: 200,
    planner: 100,
    assistant: 300,
    enabled: true,
  },
  analyst: true,
  planner: true,
  assistant: true,
};

export const adminAiLimitSchema = z.strictObject({
  enabled: z.boolean(),
  monthlyRequestLimit: quota,
});
