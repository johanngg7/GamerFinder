import type { ObjectId } from "mongodb";
import { getMongo } from "../db";
import type { Member, Party } from "./models";

export async function closeParty(pid: ObjectId, uid: string) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");

  return client.withSession((s) => s.withTransaction(async () => {
    const party = await parties.findOne({ _id: pid }, { session: s });

    if (!party) return { status: 404, body: { error: "Party not found." } };
    if (party.hostId !== uid) {
      return { status: 403, body: { error: "Only the host can close this party." } };
    }

    if (party.status === "open") {
      const now = new Date();
      await parties.updateOne(
        { _id: pid, status: "open" },
        { $set: { status: "closed", openSpots: 0 }, $max: { updatedAt: now } },
        { session: s },
      );
      await db.collection<Member>("activePartyMembers").deleteMany({ partyId: pid }, { session: s });

      for (const collection of ["partyRequests", "partyInvites"]) {
        await db.collection(collection).updateMany(
          { partyId: pid, status: "pending" },
          { $set: { status: "canceled", updatedAt: now } },
          { session: s },
        );
      }
    }

    return { status: 200, body: { id: pid.toHexString(), status: "closed" } };
  }));
}
