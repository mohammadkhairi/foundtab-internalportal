import { z } from 'zod'

export const planSchema = z.object({ plan: z.string().min(1) }).strict()

export const featureOverridesSchema = z.record(z.string(), z.boolean())

export const singleFeatureOverrideSchema = z.object({
  feature: z.string().min(1),
  enabled: z.boolean(),
  expiresAt: z.string().datetime().optional(),
}).strict()
