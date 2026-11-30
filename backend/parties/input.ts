import { z } from "zod";

const label = z.string().trim().min(1).max(64);

export const partyInput = z.strictObject({
  gameId: label,
  modeId: label,
  platform: label,
  size: z.number().int().min(2),
  description: z.string().trim().max(500).default(""),
  preferences: z.strictObject({
    region: label.optional(),
    language: label.optional(),
    experience: label.optional(),
    microphone: z.boolean().optional(),
    playStyle: z.enum(["casual", "competitive"]).optional(),
  }).default({}),
});

export type PartyInput = z.infer<typeof partyInput>;
