import { getUser } from "../auth";
import { getMongo } from "../db";

export async function GET(req) {
  try {
    const theUser = await getUser(req);
    if (!theUser) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const uid = theUser.uid;
    const db = getMongo().db();

    const blocks = await db.collection("blocks").find({ blockerId: uid }).toArray();
    const users = await db
      .collection("users")
      .find(
        { uid: { $in: blocks.map((b) => b.blockedId) } },
        { projection: { uid: 1, username: 1 } },
      )
      .toArray();

    const usernames = new Map(users.map((u) => [u.uid, u.username]));

    return Response.json(
      {
        blocked: blocks.map((b) => ({
          userId: b.blockedId,
          username: usernames.get(b.blockedId),
          createdAt: b.createdAt,
        })),
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("Could not list blocks", err);
    return Response.json({ error: "Could not load blocked users." }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const theUser = await getUser(req);
    if (!theUser) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const uid = theUser.uid;

    const body = await req.json().catch(() => null);
    if (!body || typeof body.userId !== "string" || body.userId.trim() === "" || body.userId.trim() === uid) {
      return Response.json({ error: "Choose another player" }, { status: 400 });
    }
    const targetUid = body.userId.trim();

    const db = getMongo().db();
    const exists = await db.collection("users").findOne({ uid: targetUid }, { projection: { _id: 1 } });
    if (!exists) return Response.json({ error: "Player not found" }, { status: 404 });

    await db.collection("blocks").updateOne({ blockerId: uid, blockedId: targetUid }, { $setOnInsert: { createdAt: new Date() } }, { upsert: true });
    return Response.json({ blocked: true }, { status: 200 });
  } catch (err) {
    console.error("Blocking failed", err);
    return Response.json({ error: "Could not block user." }, { status: 500 });
  }
}

export async function DELETE(req, {params}) {
  try {
    const theUser = await getUser(req);
    if (!theUser) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const uid = theUser.uid;
    const { userId } = await params;
    const result = await getMongo().db().collection("blocks").deleteOne({ blockerId: uid, blockedId: userId });
    if (result.deletedCount === 0){
      return Response.json({ error: "Could not find user." }, { status: 404 });
    }
    return Response.json({blocked: false}, {status: 200});
  } catch (err) {
    console.error("Unblocking failed", err);
    return Response.json({ error: "Could not unblock user." }, { status: 500 });
  }
}