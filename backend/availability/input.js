import {z} from 'zod'

const label = z.string().trim().min(1).max(64)

export const availabilityInput = z.strictObject({
  gameId: label,
  platform: label
})
