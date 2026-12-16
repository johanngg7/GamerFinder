import { ObjectId, type ClientSession, type Db } from "mongodb";
import { getMongo } from "../db";
import { notifyPartyMembers } from "../notifications";
import { syncParty } from "../search/parties";
import { closeParty } from "./close";
import type { Member, Party } from "./models";

async function releaseMember(db: Db, pid: ObjectId, memberId: string, session: ClientSession) {
  const result = await db.collection<Member>("activePartyMembers").deleteOne(
    { _id: memberId, partyId: pid },
    { session },
  );
  if (!result.deletedCount) return false;

  const lastUpdate = { $ifNull: ["$updatedAt", "$createdAt"] };
  const update = await db.collection<Party>("parties").updateOne(
    { _id: pid, status: "open" },
    [{
      $set: {
        openSpots: { $add: ["$openSpots", 1] },
        updatedAt: { $max: ["$$NOW", { $add: [lastUpdate, 1] }] },
      },
    }],
    { session },
  );
  if (!update.matchedCount) throw new Error("Could not free the party spot.");

  await notifyPartyMembers(pid, memberId, "partyMemberLeft", new ObjectId().toHexString(), session);

  return true;
}

export async function leaveParty(pid: ObjectId, uid: string) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");
  const party = await parties.findOne({ _id: pid }, { projection: { hostId: 1 } });

  if (!party) return { status: 404, body: { error: "Party not found." } };
  if (party.hostId === uid) return closeParty(pid, uid);

  const left = await client.withSession((s) => s.withTransaction(() => releaseMember(db, pid, uid, s)));
  if (left) await syncParty(pid);
  return { status: 200, body: { id: pid.toHexString(), status: "left" } };
}

export async function removePartyMember(pid: ObjectId, uid: string, memberId: string) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");

  const result = await client.withSession((s) => s.withTransaction(async () => {
    const party = await parties.findOne({ _id: pid }, { session: s });

    if (!party) return { status: 404, body: { error: "Party not found." } };
    if (party.hostId !== uid) {
      return { status: 403, body: { error: "Only the host can remove party members." } };
    }
    if (memberId === party.hostId) {
      return { status: 409, body: { error: "The host must leave or close the party." } };
    }
    if (party.status !== "open") {
      return { status: 409, body: { error: "This party is closed." } };
    }
    if (!(await releaseMember(db, pid, memberId, s))) {
      return { status: 404, body: { error: "Party member not found." } };
    }

    return { status: 200, body: { id: pid.toHexString(), memberId, status: "removed" } };
  }));

  if (result.status === 200) await syncParty(pid);
  return result;
}
