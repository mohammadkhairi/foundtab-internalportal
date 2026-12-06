import { z } from 'zod'

export const flagsSchema = z.record(z.string(), z.boolean())
