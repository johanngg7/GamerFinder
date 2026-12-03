import type { ClientSession, Db, ObjectId } from "mongodb";
import { getMongo } from "../db";
import { closeParty } from "./close";
import type { Member, Party } from "./models";

async function releaseMember(db: Db, pid: ObjectId, memberId: string, session: ClientSession) {
  const result = await db.collection<Member>("activePartyMembers").deleteOne(
    { _id: memberId, partyId: pid },
    { session },
  );
  if (!result.deletedCount) return false;

  const update = await db.collection<Party>("parties").updateOne(
    { _id: pid, status: "open" },
    { $inc: { openSpots: 1 }, $max: { updatedAt: new Date() } },
    { session },
  );
  if (!update.matchedCount) throw new Error("Could not free the party spot.");

  return true;
}

export async function leaveParty(pid: ObjectId, uid: string) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");
  const party = await parties.findOne({ _id: pid }, { projection: { hostId: 1 } });

  if (!party) return { status: 404, body: { error: "Party not found." } };
  if (party.hostId === uid) return closeParty(pid, uid);

  return client.withSession((s) => s.withTransaction(async () => {
    await releaseMember(db, pid, uid, s);
    return { status: 200, body: { id: pid.toHexString(), status: "left" } };
  }));
}

export async function removePartyMember(pid: ObjectId, uid: string, memberId: string) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");

  return client.withSession((s) => s.withTransaction(async () => {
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
}
