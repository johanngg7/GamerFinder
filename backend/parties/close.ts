import type { ObjectId } from "mongodb";
import { getMongo } from "../db";
import { notifyPartyMembers } from "../notifications";
import { syncParty } from "../search/parties";
import type { Member, Party } from "./models";

export async function closeParty(pid: ObjectId, uid: string) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");
  const closed = { status: 200, body: { id: pid.toHexString(), status: "closed" } };

  const result = await client.withSession((s) => s.withTransaction(async () => {
    const party = await parties.findOne({ _id: pid }, { session: s });

    if (!party) return { status: 404, body: { error: "Party not found." } };
    if (party.hostId !== uid) {
      return { status: 403, body: { error: "Only the host can close this party." } };
    }

    if (party.status !== "open") return closed;

    const lastUpdate = party.updatedAt ?? party.createdAt;
    const updatedAt = new Date(Math.max(Date.now(), (lastUpdate?.getTime() ?? 0) + 1));
    await parties.updateOne(
      { _id: pid, status: "open" },
      { $set: { status: "closed", openSpots: 0, updatedAt } },
      { session: s },
    );
    await notifyPartyMembers(pid, uid, "partyClosed", pid.toHexString(), s);
    await db.collection<Member>("activePartyMembers").deleteMany({ partyId: pid }, { session: s });

    for (const collection of ["partyRequests", "partyInvites"]) {
      await db.collection(collection).updateMany(
        { partyId: pid, status: "pending" },
        { $set: { status: "canceled", updatedAt } },
        { session: s },
      );
    }
    return null;
  }));

  if (result) return result;
  await syncParty(pid);
  return closed;
}
