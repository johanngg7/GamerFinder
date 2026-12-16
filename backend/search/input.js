import {z} from 'zod'

const label = z.string().trim().min(1).max(64)

export const searchInput = z.strictObject({
  gameId: label,
  q: z.string().trim().max(100).optional(),
  platform: label.optional(),
  region: label.optional(),
  language: label.optional(),
  experience: label.optional(),
  microphone: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  playStyle: z.enum(['casual', 'competitive']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20)
})

export const gameSearchInput = z.strictObject({
  q: label,
  limit: z.coerce.number().int().min(1).max(20).default(8)
})
