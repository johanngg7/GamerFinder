import { getAuth } from "firebase-admin/auth";
import { MongoServerError } from "mongodb";
import { z } from "zod";
import { getUid } from "./auth";
import { getBlockedIds, isBlocked } from "./blocks";
import { getMongo } from "./db";
import { sendPlayerNotification } from "./notifications";

type FriendRequest = {
  _id: string;
  senderId: string;
  recipientId: string;
  status: "pending" | "accepted" | "declined";
};

const userId = z.string().min(1).max(128);
const requestInput = z.strictObject({ userId });
const decisionInput = z.strictObject({ userId, action: z.enum(["accept", "decline"]) });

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
    return Response.json({
      names,
      requests: rows.filter((row) => row.status === "pending").map(({ senderId, recipientId }) => ({
        senderId, recipientId,
      })),
      friends: rows.filter((row) => row.status === "accepted").map((row) =>
        row.senderId === uid ? row.recipientId : row.senderId
      ),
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
      const created = await getMongo().withSession((session) => session.withTransaction(async () => {
        const allowed = await sendPlayerNotification({
          senderId: uid, recipientId, kind: "friendRequest", sourceId: requestId,
        }, session);
        if (!allowed) return false;
        await requests().insertOne({
          _id: requestId, senderId: uid, recipientId, status: "pending",
        }, { session });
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

    const { userId: senderId, action } = input.data;
    if (action === "accept" && await isBlocked(senderId, uid)) return error("Request unavailable.", 404);

    const status = action === "accept" ? "accepted" : "declined";
    const result = await requests().updateOne({
      _id: pairId(senderId, uid), senderId, recipientId: uid, status: "pending",
    }, { $set: { status } });

    if (!result.matchedCount) return error("Request not found.", 404);
    return Response.json({ status });
  });
}
