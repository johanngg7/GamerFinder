import { MongoServerError, ObjectId } from "mongodb";
import { getMongo } from "../db";
import { syncParty } from "../search/parties";
import { getMode } from "./catalog";
import type { PartyInput } from "./input";
import type { Member, Party } from "./models";

export async function createParty(uid: string, data: PartyInput) {
  const client = getMongo();
  const db = client.db();
  const mode = await getMode(data.gameId, data.modeId);

  if (!mode || data.size > mode.maxSize || !mode.platforms.includes(data.platform)) {
    return { status: 400, body: { error: "Game, mode, platform, or party size is unsupported." } };
  }

  const id = new ObjectId();
  const party: Omit<Party, "_id"> = {
    ...data,
    hostId: uid,
    status: "open",
    openSpots: data.size - 1,
    createdAt: new Date(),
  };

  try {
    await client.withSession((s) => s.withTransaction(async () => {
      await db.collection<Member>("activePartyMembers").insertOne(
        { _id: uid, partyId: id, platform: data.platform },
        { session: s },
      );
      await db.collection<Party>("parties").insertOne({ _id: id, ...party }, { session: s });
    }));
  } catch (err) {
    if (err instanceof MongoServerError && err.code === 11000) {
      return { status: 409, body: { error: "You already belong to an active party." } };
    }

    throw err;
  }

  await syncParty(id);
  return { status: 201, body: { id: id.toHexString(), ...party } };
}
