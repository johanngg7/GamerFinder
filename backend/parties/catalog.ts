import type { ClientSession } from "mongodb";
import { getMongo } from "../db";

type Mode = {
  id: string;
  maxSize: number;
  platforms: string[];
  crossPlayGroups?: string[][];
};

type Game = {
  _id: string;
  modes: Mode[];
};

export async function getMode(gameId: string, modeId: string, session?: ClientSession) {
  const game = await getMongo().db().collection<Game>("games").findOne(
    { _id: gameId },
    { session },
  );

  return game?.modes?.find((mode) => mode.id === modeId);
}

export function canPlayTogether(mode: Mode, a: string, b: string) {
  if (!mode.platforms.includes(a) || !mode.platforms.includes(b)) {
    return false;
  }

  return a === b || !!mode.crossPlayGroups?.some((group) => group.includes(a) && group.includes(b));
}
