import type { ClientSession } from "mongodb";
import { getMongo } from "./db";

export async function isBlocked(a: string, b: string, session?: ClientSession) {
  const block = await getMongo().db().collection("blocks").findOne({
    $or: [
      { blockerId: a, blockedId: b },
      { blockerId: b, blockedId: a },
    ],
  }, { session, projection: { _id: 1 } });

  return !!block;
}
