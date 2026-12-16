import { MongoServerError, ObjectId, type ClientSession, type Collection } from "mongodb";
import { isBlocked } from "../blocks";
import { getMongo } from "../db";
import { notifyPartyMembers, sendPlayerNotification } from "../notifications";
import { syncParty } from "../search/parties";
import { canPlayTogether, getMode } from "./catalog";
import type { Action } from "./input";
import type { Member, Party } from "./models";

type JoinReq = {
  _id: ObjectId;
  partyId: ObjectId;
  userId: string;
  platform: string;
  status: "pending" | "accepted" | "declined" | "canceled";
  createdAt: Date;
  updatedAt?: Date;
};

const missing = { status: 404, body: { error: "Party not found." } };
const unavailable = { status: 409, body: { error: "This party is full or closed." } };
const active = { status: 409, body: { error: "The player already belongs to an active party." } };
const incompatible = { status: 400, body: { error: "That platform is incompatible with this party." } };
const decisions = { accept: "accepted", decline: "declined", cancel: "canceled" } as const;

let pendingIdx: Promise<string> | undefined;

function ensurePendingIndex(reqs: Collection<JoinReq>) {
  pendingIdx ??= reqs.createIndex({ partyId: 1, userId: 1 }, {
    name: "one_pending_request",
    unique: true,
    partialFilterExpression: { status: "pending" },
  }).catch((err) => {
    pendingIdx = undefined;
    throw err;
  });

  return pendingIdx;
}

function view({ _id, partyId, ...req }: JoinReq) {
  return { id: _id.toHexString(), partyId: partyId.toHexString(), ...req };
}

export async function joinError(party: Party, uid: string, plat: string, s: ClientSession) {
  if (await isBlocked(party.hostId, uid, s)) {
    return { status: 403, body: { error: "This join request is not allowed." } };
  }

  const mode = await getMode(party.gameId, party.modeId, s);
  if (!mode || !canPlayTogether(mode, party.platform, plat)) {
    return incompatible;
  }

  const members = getMongo().db().collection<Member>("activePartyMembers");
  const plats = await members.distinct("platform", { partyId: party._id }, { session: s });

  if (plats.some((p) => p !== undefined && !canPlayTogether(mode, p, plat))) {
    return incompatible;
  }
}

export async function admitPartyMember(
  party: Party,
  { userId, platform }: { userId: string; platform: string },
  now: Date,
  session: ClientSession,
  sourceId: string,
) {
  if (party.status !== "open" || party.openSpots < 1) return unavailable;

  const error = await joinError(party, userId, platform, session);
  if (error) return error;

  const db = getMongo().db();
  const lastUpdate = Math.max(party.updatedAt?.getTime() ?? 0, party.createdAt?.getTime() ?? 0);
  const updatedAt = new Date(Math.max(now.getTime(), lastUpdate + 1));
  const update = await db.collection<Party>("parties").updateOne(
    { _id: party._id, hostId: party.hostId, status: "open", openSpots: { $gt: 0 } },
    { $inc: { openSpots: -1 }, $set: { updatedAt } },
    { session },
  );
  if (!update.modifiedCount) return unavailable;

  await db.collection<Member>("activePartyMembers").insertOne(
    { _id: userId, partyId: party._id, platform },
    { session },
  );
  await notifyPartyMembers(party._id, userId, "partyMemberJoined", sourceId, session);
}

export async function listRequests(pid: ObjectId, uid: string) {
  const db = getMongo().db();
  const party = await db.collection<Party>("parties").findOne({ _id: pid });

  if (!party) {
    return missing;
  }

  const filter = party.hostId === uid ? {} : { userId: uid };
  const reqs = await db.collection<JoinReq>("partyRequests")
    .find({ partyId: pid, status: "pending", ...filter })
    .sort({ createdAt: 1, _id: 1 })
    .toArray();
  const users = await db.collection<{ uid: string; username?: string }>("users")
    .find({ uid: { $in: reqs.map((r) => r.userId) } }, { projection: { uid: 1, username: 1 } })
    .toArray();
  const names = new Map(users.map((u) => [u.uid, u.username]));

  return { status: 200, body: { requests: reqs.map((r) => ({ ...view(r), username: names.get(r.userId) })) } };
}

export async function sendRequest(pid: ObjectId, uid: string, plat: string) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");
  const reqs = db.collection<JoinReq>("partyRequests");
  const members = db.collection<Member>("activePartyMembers");
  await ensurePendingIndex(reqs);

  const id = new ObjectId();

  try {
    return await client.withSession((s) => s.withTransaction(async () => {
      const party = await parties.findOne({ _id: pid }, { session: s });

      if (!party) return missing;
      if (party.hostId === uid) {
        return { status: 409, body: { error: "You already host this party." } };
      }
      if (party.status !== "open" || party.openSpots < 1) return unavailable;
      if (await members.findOne({ _id: uid }, { session: s })) return active;

      const err = await joinError(party, uid, plat, s);
      if (err) return err;

      const now = new Date();
      const updatedAt = new Date(Math.max(now.getTime(), (party.updatedAt?.getTime() ?? 0) + 1));
      const res = await parties.updateOne(
        { _id: pid, status: "open", openSpots: { $gt: 0 } },
        { $set: { updatedAt } },
        { session: s },
      );
      if (!res.modifiedCount) return unavailable;

      const req: JoinReq = {
        _id: id, partyId: pid, userId: uid, platform: plat, status: "pending", createdAt: now,
      };
      await reqs.insertOne(req, { session: s });
      await sendPlayerNotification({
        senderId: uid, recipientId: party.hostId, kind: "partyRequest",
        sourceId: id.toHexString(), partyId: pid.toHexString(),
      }, s);

      return { status: 201, body: view(req) };
    }));
  } catch (err) {
    if (err instanceof MongoServerError && err.code === 11000) {
      return { status: 409, body: { error: "You already have a pending request for this party." } };
    }

    throw err;
  }
}

export async function decideRequest(pid: ObjectId, id: ObjectId, uid: string, action: Action) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");
  const reqs = db.collection<JoinReq>("partyRequests");
  const status = decisions[action];

  try {
    const result = await client.withSession((s) => s.withTransaction(async () => {
      const party = await parties.findOne({ _id: pid }, { session: s });
      if (!party) return missing;

      const req = await reqs.findOne({ _id: id, partyId: pid }, { session: s });
      if (!req) {
        return { status: 404, body: { error: "Join request not found." } };
      }
      if (uid !== (action === "cancel" ? req.userId : party.hostId)) {
        return { status: 403, body: { error: "You cannot change this join request." } };
      }
      if (req.status === status) return { status: 200, body: view(req) };
      if (req.status !== "pending") {
        return { status: 409, body: { error: "This join request is no longer pending." } };
      }

      const now = new Date();
      if (action === "accept") {
        const err = await admitPartyMember(party, req, now, s, id.toHexString());
        if (err) return err;
      }

      const res = await reqs.updateOne(
        { _id: id, partyId: pid, status: "pending" },
        { $set: { status, updatedAt: now } },
        { session: s },
      );
      if (!res.modifiedCount) throw new Error("Join request changed during the transaction.");

      if (action !== "cancel") {
        const kind = action === "accept" ? "partyRequestAccepted" : "partyRequestDeclined";
        await sendPlayerNotification({
          senderId: uid, recipientId: req.userId, kind,
          sourceId: id.toHexString(), partyId: pid.toHexString(),
        }, s);
      }

      return { status: 200, body: view({ ...req, status, updatedAt: now }), admitted: action === "accept" };
    }));

    if ("admitted" in result && result.admitted) await syncParty(pid);
    return { status: result.status, body: result.body };
  } catch (err) {
    if (err instanceof MongoServerError && err.code === 11000) return active;
    throw err;
  }
}
