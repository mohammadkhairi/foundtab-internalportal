import { z } from 'zod'

export const planSchema = z.object({ plan: z.string().min(1) }).strict()

export const featureOverridesSchema = z.record(z.string(), z.boolean())
