import { MongoServerError, ObjectId } from "mongodb";
import { getMongo } from "../db";
import type { PartyInput } from "./input";

type Game = {
  _id: string;
  modes: { id: string; maxSize: number; platforms: string[] }[];
};

type Member = {
  _id: string;
  partyId: ObjectId;
};

export async function createParty(uid: string, data: PartyInput) {
  const client = getMongo();
  const db = client.db();
  const game = await db.collection<Game>("games").findOne({ _id: data.gameId });
  const mode = game?.modes.find((mode) => mode.id === data.modeId);

  if (!mode || data.size > mode.maxSize || !mode.platforms.includes(data.platform)) {
    return { status: 400, body: { error: "Game, mode, platform, or party size is unsupported." } };
  }

  const id = new ObjectId();
  const party = {
    ...data,
    hostId: uid,
    status: "open",
    openSpots: data.size - 1,
    createdAt: new Date(),
  };

  try {
    await client.withSession((s) => s.withTransaction(async () => {
      await db.collection<Member>("activePartyMembers").insertOne(
        { _id: uid, partyId: id },
        { session: s },
      );
      await db.collection("parties").insertOne({ _id: id, ...party }, { session: s });
    }));
  } catch (err) {
    if (err instanceof MongoServerError && err.code === 11000) {
      return { status: 409, body: { error: "You already belong to an active party." } };
    }

    throw err;
  }

  return { status: 201, body: { id: id.toHexString(), ...party } };
}
