import type { ClientSession } from "mongodb";
import { getMongo } from "./db";

export async function getBlockedIds(uid: string, session?: ClientSession) {
  const rows = await getMongo().db().collection<{ blockerId: string; blockedId: string }>("blocks").find({
    $or: [{ blockerId: uid }, { blockedId: uid }],
  }, { session, projection: { blockerId: 1, blockedId: 1 } }).toArray();

  return rows.map(({ blockerId, blockedId }) => blockerId === uid ? blockedId : blockerId);
}

export async function isBlocked(a: string, b: string, session?: ClientSession) {
  const block = await getMongo().db().collection("blocks").findOne({
    $or: [
      { blockerId: a, blockedId: b },
      { blockerId: b, blockedId: a },
    ],
  }, { session, projection: { _id: 1 } });

  return !!block;
}
