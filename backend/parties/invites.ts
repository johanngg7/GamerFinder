import { MongoServerError, ObjectId, type Collection } from "mongodb";
import { getBlockedIds, isBlocked } from "../blocks";
import { getMongo } from "../db";
import { sendPlayerNotification } from "../notifications";
import { syncParty } from "../search/parties";
import { canPlayTogether, getMode } from "./catalog";
import type { Member, Party } from "./models";
import { admitPartyMember } from "./requests";

type Invite = {
  _id: ObjectId;
  partyId: ObjectId;
  userId: string;
  platform: string;
  status: "pending" | "accepted" | "declined" | "canceled";
  createdAt: Date;
  updatedAt?: Date;
};

type FindAvailablePlatform = (userId: string, gameId: string) => Promise<string | null>;
type InviteAction = "accept" | "decline";

const missingParty = { status: 404, body: { error: "Party not found." } };
const unavailableParty = { status: 409, body: { error: "This party is full or closed." } };
const activePlayer = { status: 409, body: { error: "The player already belongs to an active party." } };
const blockedInvite = { status: 403, body: { error: "This invitation is not allowed." } };

let pendingIndex: Promise<string> | undefined;

function ensurePendingIndex(invites: Collection<Invite>) {
  pendingIndex ??= invites.createIndex({ partyId: 1, userId: 1 }, {
    name: "one_pending_invite",
    unique: true,
    partialFilterExpression: { status: "pending" },
  }).catch((error) => {
    pendingIndex = undefined;
    throw error;
  });

  return pendingIndex;
}

function view({ _id, partyId, ...invite }: Invite) {
  return { id: _id.toHexString(), partyId: partyId.toHexString(), ...invite };
}

export async function sendInvite(
  partyId: ObjectId,
  hostId: string,
  userId: string,
  findAvailablePlatform: FindAvailablePlatform,
) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");
  const invites = db.collection<Invite>("partyInvites");
  const members = db.collection<Member>("activePartyMembers");
  await ensurePendingIndex(invites);

  const inviteId = new ObjectId();

  try {
    return await client.withSession((session) => session.withTransaction(async () => {
      const party = await parties.findOne({ _id: partyId }, { session });

      if (!party) return missingParty;
      if (party.hostId !== hostId) {
        return { status: 403, body: { error: "Only the host can invite players." } };
      }
      if (userId === hostId) {
        return { status: 409, body: { error: "You already host this party." } };
      }
      if (party.status !== "open" || party.openSpots < 1) return unavailableParty;
      if (party.openSpots !== party.size - 1) {
        return { status: 409, body: { error: "You can invite players while you are the only party member." } };
      }
      if (await isBlocked(hostId, userId, session)) return blockedInvite;
      if (await members.findOne({ _id: userId }, { session })) return activePlayer;

      const platform = await findAvailablePlatform(userId, party.gameId);
      if (!platform) {
        return { status: 409, body: { error: "This player is no longer available for this game." } };
      }

      const mode = await getMode(party.gameId, party.modeId, session);
      if (!mode || !canPlayTogether(mode, party.platform, platform)) {
        return { status: 400, body: { error: "That platform is incompatible with this party." } };
      }

      const now = new Date();
      const updatedAt = new Date(Math.max(now.getTime(), (party.updatedAt?.getTime() ?? 0) + 1));
      const update = await parties.updateOne(
        { _id: partyId, hostId, status: "open", openSpots: party.openSpots },
        { $set: { updatedAt } },
        { session },
      );
      if (!update.modifiedCount) return unavailableParty;

      const invite: Invite = {
        _id: inviteId, partyId, userId, platform, status: "pending", createdAt: now,
      };
      await sendPlayerNotification({
        senderId: hostId, recipientId: userId, kind: "partyInvite",
        sourceId: inviteId.toHexString(), partyId: partyId.toHexString(),
      }, session);
      await invites.insertOne(invite, { session });
      return { status: 201, body: view(invite) };
    }));
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return { status: 409, body: { error: "This player already has a pending invitation to this party." } };
    }
    throw error;
  }
}

export async function pendingInvites(userId: string) {
  const db = getMongo().db();
  const blockedIds = await getBlockedIds(userId);
  const invites = await db.collection<Invite>("partyInvites").find({ userId, status: "pending" })
    .sort({ createdAt: -1 }).toArray();
  const parties = await db.collection<Party>("parties").find({
    _id: { $in: invites.map((invite) => invite.partyId) },
    status: "open", hostId: { $nin: blockedIds }, openSpots: { $gt: 0 },
  }).toArray();

  return invites.flatMap((invite) => {
    const party = parties.find(({ _id }) => _id.equals(invite.partyId));
    if (!party) return [];
    return [{ ...view(invite), gameId: party.gameId }];
  });
}

export async function decideInvite(partyId: ObjectId, inviteId: ObjectId, userId: string, action: InviteAction) {
  const client = getMongo();
  const db = client.db();
  const parties = db.collection<Party>("parties");
  const invites = db.collection<Invite>("partyInvites");
  const status = action === "accept" ? "accepted" : "declined";

  try {
    const result = await client.withSession((session) => session.withTransaction(async () => {
      const party = await parties.findOne({ _id: partyId }, { session });
      if (!party) return missingParty;

      const invite = await invites.findOne({ _id: inviteId, partyId }, { session });
      if (!invite) {
        return { status: 404, body: { error: "Party invitation not found." } };
      }
      if (invite.userId !== userId) {
        return { status: 403, body: { error: "Only the invited player can respond to this invitation." } };
      }
      if (invite.status === status) return { status: 200, body: view(invite) };
      if (invite.status !== "pending") {
        return { status: 409, body: { error: "This invitation is no longer pending." } };
      }
      if (party.status !== "open") return unavailableParty;

      const now = new Date();
      if (action === "accept") {
        const error = await admitPartyMember(party, invite, now, session, inviteId.toHexString());
        if (error) return error.status === 403 ? blockedInvite : error;
      }

      const update = await invites.updateOne(
        { _id: inviteId, partyId, status: "pending" },
        { $set: { status, updatedAt: now } },
        { session },
      );
      if (!update.modifiedCount) throw new Error("Party invitation changed during the transaction.");

      return { status: 200, body: view({ ...invite, status, updatedAt: now }), admitted: action === "accept" };
    }));

    if ("admitted" in result && result.admitted) await syncParty(partyId);
    return { status: result.status, body: result.body };
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return activePlayer;
    throw error;
  }
}
