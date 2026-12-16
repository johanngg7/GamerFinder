import type { ClientSession, ObjectId } from "mongodb";
import type { Member } from "./parties/models";
import { z } from "zod";
import { getUid } from "./auth";
import { getBlockedIds, isBlocked } from "./blocks";
import { getMongo } from "./db";

type PlayerNotification = {
  _id: string;
  senderId: string;
  recipientId: string;
  kind: string;
  sourceId: string;
  partyId?: string;
  createdAt: Date;
  readAt: Date | null;
};

type NotificationInput = {
  senderId: string;
  recipientId: string;
  kind: string;
  sourceId: string;
  partyId?: string;
};

function notifications() {
  return getMongo().db().collection<PlayerNotification>("notifications");
}

export async function sendPlayerNotification(input: NotificationInput, session?: ClientSession) {
  const { senderId, recipientId, kind, sourceId } = input;
  if (senderId === recipientId) return false;

  const blocked = await isBlocked(senderId, recipientId, session);
  if (blocked) return false;

  const notificationId = JSON.stringify([recipientId, senderId, kind, sourceId]);
  const notification = { ...input, createdAt: new Date(), readAt: null };

  await notifications().updateOne(
    { _id: notificationId },
    { $setOnInsert: notification },
    { session, upsert: true },
  );
  return true;
}

export async function notifyPartyMembers(
  partyId: ObjectId,
  senderId: string,
  kind: string,
  sourceId: string,
  session: ClientSession,
) {
  const members = await getMongo().db().collection<Member>("activePartyMembers")
    .find({ partyId, _id: { $ne: senderId } }, { session }).toArray();

  for (const member of members) {
    await sendPlayerNotification({
      senderId, recipientId: member._id, kind, sourceId, partyId: partyId.toHexString(),
    }, session);
  }
}

const readInput = z.strictObject({ id: z.string().min(1).max(1024) });
const headers = { "Cache-Control": "private, no-store" };

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

export async function GET(req: Request) {
  try {
    const uid = await getUid(req);
    if (!uid) {
      return reply({ error: "Sign in." }, 401);
    }

    const blockedIds = await getBlockedIds(uid);
    const filter = { recipientId: uid, senderId: { $nin: blockedIds } };
    const [rows, unreadCount] = await Promise.all([
      notifications().find(filter).sort({ readAt: 1, createdAt: -1, _id: 1 }).limit(50).toArray(),
      notifications().countDocuments({ ...filter, readAt: null }),
    ]);
    const senderIds = [...new Set(rows.map((row) => row.senderId))];
    const users = await getMongo().db().collection<{ uid: string; username?: string }>("users")
      .find({ uid: { $in: senderIds } }, { projection: { uid: 1, username: 1 } }).toArray();
    const names = new Map(users.map((user) => [user.uid, user.username]));

    return reply({
      unreadCount,
      notifications: rows.map((row) => ({
        id: row._id,
        kind: row.kind,
        name: names.get(row.senderId) ?? "Player",
        unread: row.readAt === null
      }))
    });
  } catch {
    return reply({ error: "Could not load notifications." }, 500);
  }
}

export async function PATCH(req: Request) {
  try {
    const uid = await getUid(req);
    if (!uid) {
      return reply({ error: "Sign in." }, 401);
    }

    const input = readInput.safeParse(await req.json().catch(() => null));
    if (!input.success) {
      return reply({ error: "Invalid notification." }, 400);
    }

    const blockedIds = await getBlockedIds(uid);
    const filter = { _id: input.data.id, recipientId: uid, senderId: { $nin: blockedIds } };
    const result = await notifications().updateOne({ ...filter, readAt: null }, { $set: { readAt: new Date() } });
    if (!result.matchedCount && !(await notifications().findOne(filter))) {
      return reply({ error: "Notification not found." }, 404);
    }
    return reply({ ok: true });
  } catch {
    return reply({ error: "Could not mark notification as read." }, 500);
  }
}
