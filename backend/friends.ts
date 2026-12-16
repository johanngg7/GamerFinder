import { getAuth } from "firebase-admin/auth";
import { MongoServerError, ObjectId } from "mongodb";
import { getAvailability } from "./availability/availability";
import { z } from "zod";
import { getUid } from "./auth";
import { getBlockedIds, isBlocked } from "./blocks";
import { getMongo } from "./db";
import { sendPlayerNotification } from "./notifications";

type FriendRequest = {
  _id: string;
  senderId: string;
  recipientId: string;
  status: "pending" | "accepted" | "declined" | "canceled";
};

const userId = z.string().min(1).max(128);
const requestInput = z.strictObject({ userId });
const decisionInput = z.strictObject({ userId, action: z.enum(["accept", "decline", "cancel", "remove"]) });

function requests() {
  return getMongo().db().collection<FriendRequest>("friendRequests");
}

function pairId(a: string, b: string) {
  return JSON.stringify([a, b].sort());
}

function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

async function withUser(req: Request, run: (uid: string) => Promise<Response>) {
  try {
    const uid = await getUid(req);
    if (!uid) return error("Sign in.", 401);
    return await run(uid);
  } catch {
    return error("Friend request failed.", 500);
  }
}

export function GET(req: Request) {
  return withUser(req, async (uid) => {
    const blockedIds = await getBlockedIds(uid);
    const username = new URL(req.url).searchParams.get("username")?.trim();

    if (username !== undefined) {
      if (!/^[A-Za-z0-9_]{2,20}$/.test(username)) {
        return error("Invalid username.", 400);
      }

      const players = await getMongo().db().collection<{ uid: string; username: string }>("users")
        .find({
          uid: { $type: "string", $nin: [uid, ...blockedIds] },
          username: { $regex: "^" + username, $options: "i" },
        }, { projection: { _id: 0, uid: 1, username: 1 } })
        .sort({ username: 1 }).limit(10).toArray();

      return Response.json({ players }, { headers: { "Cache-Control": "private, no-store" } });
    }

    const rows = await requests().find({
      $or: [
        { senderId: uid, recipientId: { $nin: blockedIds } },
        { recipientId: uid, senderId: { $nin: blockedIds } },
      ],
      status: { $in: ["pending", "accepted"] },
    }).toArray();

    const ids = rows.map((row) => row.senderId === uid ? row.recipientId : row.senderId);
    const users = await getMongo().db().collection<{ uid: string; username: string }>("users")
      .find({ uid: { $in: ids } }, { projection: { uid: 1, username: 1 } }).toArray();
    const names = Object.fromEntries(users.map(({ uid, username }) => [uid, username]));
    const friends = rows.filter((row) => row.status === "accepted").map((row) =>
      row.senderId === uid ? row.recipientId : row.senderId
    );
    let available: Record<string, number> = {};
    try {
      const statuses = await Promise.all(friends.map((friendId) => getAvailability(friendId)));
      available = Object.fromEntries(statuses.filter((status) => status !== null).map((status) =>
        [status.userId, Date.parse(status.expiresAt)]
      ));
    } catch {
      available = {};
    }

    return Response.json({
      names,
      available,
      requests: rows.filter((row) => row.status === "pending").map(({ senderId, recipientId }) => ({
        senderId, recipientId,
      })),
      friends,
    }, { headers: { "Cache-Control": "private, no-store" } });
  });
}

export function POST(req: Request) {
  return withUser(req, async (uid) => {
    const input = requestInput.safeParse(await req.json().catch(() => null));
    if (!input.success || input.data.userId === uid) return error("Choose another player.", 400);

    const recipientId = input.data.userId;
    if (await isBlocked(uid, recipientId)) return error("Player unavailable.", 404);

    try {
      if ((await getAuth().getUser(recipientId)).disabled) return error("Player unavailable.", 404);
    } catch (err) {
      if (err && typeof err === "object" && "code" in err && err.code === "auth/user-not-found") {
        return error("Player unavailable.", 404);
      }
      throw err;
    }

    try {
      const requestId = pairId(uid, recipientId);
      const eventId = new ObjectId().toHexString();
      const created = await getMongo().withSession((session) => session.withTransaction(async () => {
        const allowed = await sendPlayerNotification({
          senderId: uid, recipientId, kind: "friendRequest", sourceId: eventId,
        }, session);
        if (!allowed) {
          return false;
        }
        await requests().updateOne(
          { _id: requestId, status: "canceled" },
          { $set: { senderId: uid, recipientId, status: "pending" } },
          { session, upsert: true },
        );
        return true;
      }));
      if (!created) return error("Player unavailable.", 404);
    } catch (err) {
      if (err instanceof MongoServerError && err.code === 11000) return error("Request already exists.", 409);
      throw err;
    }

    return Response.json({ status: "pending" }, { status: 201 });
  });
}

export function PATCH(req: Request) {
  return withUser(req, async (uid) => {
    const input = decisionInput.safeParse(await req.json().catch(() => null));
    if (!input.success || input.data.userId === uid) return error("Invalid request.", 400);

    const { userId: otherId, action } = input.data;

    if (action === "remove") {
      const result = await requests().updateOne(
        { _id: pairId(uid, otherId), status: "accepted" },
        { $set: { status: "canceled" } },
      );
      if (!result.matchedCount) {
        return error("Friend not found.", 404);
      }
      return Response.json({ status: "canceled" });
    }
    if (action === "accept" && await isBlocked(otherId, uid)) return error("Request unavailable.", 404);

    const senderId = action === "cancel" ? uid : otherId;
    const recipientId = action === "cancel" ? otherId : uid;
    const decisions = { accept: "accepted", decline: "declined", cancel: "canceled" } as const;
    const status = decisions[action];
    const result = await requests().updateOne({
      _id: pairId(senderId, recipientId), senderId, recipientId, status: "pending",
    }, { $set: { status } });

    if (!result.matchedCount) return error("Request not found.", 404);
    return Response.json({ status });
  });
}
