import type { ObjectId } from "mongodb";
import { getMongo } from "../db";
import { closeParty } from "./close";
import type { Member, Party } from "./models";

export async function leaveParty(pid: ObjectId, uid: string) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");
  const party = await parties.findOne({ _id: pid }, { projection: { hostId: 1 } });

  if (!party) return { status: 404, body: { error: "Party not found." } };
  if (party.hostId === uid) return closeParty(pid, uid);

  return client.withSession((s) => s.withTransaction(async () => {
    const members = db.collection<Member>("activePartyMembers");
    const res = await members.deleteOne({ _id: uid, partyId: pid }, { session: s });

    if (res.deletedCount) {
      const update = await parties.updateOne(
        { _id: pid, status: "open" },
        { $inc: { openSpots: 1 }, $max: { updatedAt: new Date() } },
        { session: s },
      );
      if (!update.matchedCount) throw new Error("Could not free the party spot.");
    }

    return { status: 200, body: { id: pid.toHexString(), status: "left" } };
  }));
}
