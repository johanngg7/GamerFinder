import { getUser } from "../auth";
import { getMongo } from "../db";
import { isBlocked } from "../blocks";

export async function GET(req, { params }) {
  const theUser = await getUser(req);
  if (!theUser) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const uid = theUser.uid;
  const { userId } = await params;

  try {
    const users = getMongo().db().collection("users");
    const user = await users.findOne({ uid: userId, profileComplete: true });
    if (!user || (await isBlocked(uid, userId))) {
      return Response.json({ error: "User not found." }, { status: 404 });
    }

    const favoriteIds = user.profile.favoriteGames ?? [];

    const gameDocs = await getMongo()
      .db()
      .collection("games")
      .find({ _id: { $in: favoriteIds } }, { projection: { name: 1 } })
      .toArray();

    const favoriteGames = gameDocs.map((g) => ({ id: g._id, name: g.name }));

    return Response.json({
      userId: user.uid,
      username: user.username,
      profile: user.profile,
      favoriteGames,
    });
  } catch (err) {
    console.error("/api/users: ", err);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
