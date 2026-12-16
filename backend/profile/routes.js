import { getUid } from "../auth";
import { getMongo } from "../db";
import { validateProfile } from "./validate";

export async function GET(req) {
  const uid = await getUid(req);
  if (!uid) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const users = getMongo().db().collection("users");

    const user = await users.findOne({ uid });

    return Response.json({
      username: user?.username ?? null,
      profile: user?.profile ?? null,
    });
  } catch (err) {
    console.error("/api/profile: ", err);
    return Response.json({ error: "Server error." }, { status: 500 });
  }
}

export async function PUT(req) {
  const uid = await getUid(req);
  if (!uid) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  let username = "";
  if (typeof body?.username === "string") {
    username = body.username.trim();
  }

  try {
    if (!username) throw new Error("Please enter a username");
    if (username.length < 3 || username.length > 20) {
      throw new Error("Username must be 3 to 20 characters.");
    }
    if (!/^[A-Za-z0-9_]+$/.test(username)) {
      throw new Error("Username can only contain letters, numbers, and underscores.");
    }
  } catch (err) {
    return Response.json({ error: err.message }, { status: 400 });
  }

  const { error, data } = validateProfile(body?.profile);
  if (error) return Response.json({ error }, { status: 400 });

  try {
    const users = getMongo().db().collection("users");

    const taken = await users.findOne(
      { username, uid: { $ne: uid } },
      { collation: { locale: "en", strength: 1 } },
    );
    if (taken) {
      return Response.json({ error: "That username is taken." }, { status: 400 });
    }

    const result = await users.updateOne(
      { uid },
      { $set: { username, profile: data, profileComplete: true, updatedAt: new Date() } },
    );
    if (result.matchedCount === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }
  } catch (err) {
    console.error("/api/profile: ", err);
    return Response.json({ error: "Server error." }, { status: 500 });
  }

  return Response.json({ ok: true });
}
