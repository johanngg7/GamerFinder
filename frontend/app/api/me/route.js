import { getUser } from "@backend/auth";
import { getMongo } from "@backend/db";

export async function GET(req) {
  const theUser = await getUser(req);
  if (!theUser) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const uid = theUser.uid;

  const users = getMongo().db().collection("users");
  await users.updateOne(
    { uid },
    {
      $setOnInsert: {
        uid,
        email: theUser.email,
        profileComplete: false,
        role: "user",
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );

  const user = await users.findOne({ uid });
  return Response.json({
    profileComplete: user.profileComplete,
    role: user.role,
    username: user.username ?? null,
    email: user.email ?? null,
  });
}
