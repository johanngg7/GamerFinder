import { ObjectId, type ClientSession } from "mongodb";
import { z } from "zod";
import { getUid } from "../auth";
import { getMongo } from "../db";
import type { Member, Party } from "../parties/models";

type Message = {
  _id: ObjectId;
  partyId: ObjectId;
  userId: string;
  text: string;
  readers: string[];
  unreadBy: string[];
  createdAt: Date;
};

type Block = { blockerId: string; blockedId: string };
type Context = { params: Promise<{ partyId: string }> };
type Action = "list" | "send" | "read";

const id = z.string().regex(/^[a-f\d]{24}$/i);
const sendInput = z.strictObject({ text: z.string().trim().min(1).max(500) });
const readInput = z.strictObject({ through: id });
const headers = { "Cache-Control": "private, no-store" };

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

async function partyChat(req: Request, { params }: Context, action: Action) {
  try {
    const uid = await getUid(req);
    if (!uid) return reply({ error: "Sign in required." }, 401);

    const { partyId } = await params;
    if (!id.safeParse(partyId).success) return reply({ error: "Invalid party." }, 400);

    const body = action === "list" ? null : await req.json().catch(() => null);
    const send = action === "send" ? sendInput.safeParse(body) : null;
    const read = action === "read" ? readInput.safeParse(body) : null;
    if (send && !send.success) return reply({ error: "Invalid message." }, 400);
    if (read && !read.success) return reply({ error: "Invalid message ID." }, 400);

    const pid = new ObjectId(partyId);
    const client = getMongo();
    const db = client.db();
    const members = db.collection<Member>("activePartyMembers");
    const messages = db.collection<Message>("partyMessages");

    return await client.withSession((session: ClientSession) => session.withTransaction(async () => {
      const member = await members.findOne({ _id: uid, partyId: pid }, { session });
      if (!member) return reply({ error: "Party members only." }, 403);

      const party = await db.collection<Party>("parties").findOne({ _id: pid, status: "open" }, { session });
      if (!party) return reply({ error: "Party not open." }, 404);

      const blocks = await db.collection<Block>("blocks").find({
        $or: [{ blockerId: uid }, { blockedId: uid }],
      }, { session }).toArray();
      const denied = blocks.map((block) => block.blockerId === uid ? block.blockedId : block.blockerId);
      if (denied.includes(party.hostId)) return reply({ error: "Party unavailable." }, 403);

      const visible = { partyId: pid, readers: uid, userId: { $nin: denied } };

      if (send?.success) {
        const roster = await members.find({ partyId: pid, _id: { $nin: denied } }, { session }).toArray();
        const readers = roster.map((player) => player._id);
        const message = {
          _id: new ObjectId(),
          partyId: pid,
          userId: uid,
          text: send.data.text,
          readers,
          unreadBy: readers.filter((userId) => userId !== uid),
          createdAt: new Date(),
        };
        await messages.insertOne(message, { session });
        return reply({ id: message._id, createdAt: message.createdAt }, 201);
      }

      if (read?.success) {
        const through = await messages.findOne({ ...visible, _id: new ObjectId(read.data.through) }, { session });
        if (!through) return reply({ error: "Message not found." }, 404);

        await messages.updateMany({
          ...visible,
          unreadBy: uid,
          $or: [
            { createdAt: { $lt: through.createdAt } },
            { createdAt: through.createdAt, _id: { $lte: through._id } },
          ],
        }, { $pull: { unreadBy: uid } }, { session });
      }

      const unreadCount = await messages.countDocuments({ ...visible, unreadBy: uid }, { session });
      if (action === "read") return reply({ unreadCount });

      const latest = await messages.find(visible, { session })
        .sort({ createdAt: -1, _id: -1 }).limit(50).toArray();

      return reply({
        unreadCount,
        messages: latest.reverse().map((message) => ({
          id: message._id,
          userId: message.userId,
          text: message.text,
          createdAt: message.createdAt,
          unread: message.unreadBy.includes(uid),
        })),
      });
    }, { readConcern: { level: "snapshot" } }));
  } catch (err) {
    console.error("Party chat failed.", err);
    return reply({ error: "Party chat unavailable." }, 500);
  }
}

export function GET(req: Request, ctx: Context) {
  return partyChat(req, ctx, "list");
}

export function POST(req: Request, ctx: Context) {
  return partyChat(req, ctx, "send");
}

export function PATCH(req: Request, ctx: Context) {
  return partyChat(req, ctx, "read");
}
