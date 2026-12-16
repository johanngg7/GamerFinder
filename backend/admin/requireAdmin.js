import { getUid } from "../auth";
import { getMongo } from "../db";

export async function requireAdmin(req) {
  const uid = await getUid(req);
  if (!uid) {
    return { response: Response.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const user = await getMongo()
    .db()
    .collection("users")
    .findOne({ uid }, { projection: { role: 1 } });
  if (user.role !== "admin") {
    return { response: Response.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { uid };
}
