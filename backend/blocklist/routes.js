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
    console.error(`Could not list blocks`, err);
    return Response.json({ error: "Could not load blocked users." }, { status: 500 });
  }
}
