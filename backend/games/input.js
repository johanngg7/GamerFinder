import {z} from 'zod'
import {PLATFORMS} from './seedGames'

const label = z.string().trim().min(1).max(64)

export const gameListInput = z.strictObject({
  q: label.optional(),
  genre: label.optional(),
  platform: z.enum(Object.keys(PLATFORMS)).optional()
})

export const gameIdInput = z.string().regex(/^[a-z0-9-]{1,64}$/)
