import { getUid } from "../auth";
import { getMongo } from "../db";
import { REPORT_REASONS } from "./options";

export async function POST(req) {
  const uid = await getUid(req);
  if (!uid) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!body) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const targetUsername = typeof body.username === "string" ? body.username.trim() : "";
  const reason = body.reason;
  const details = typeof body.details === "string" ? body.details.trim() : "";

  if (!targetUsername) {
    return Response.json({ error: "Enter a username." }, { status: 400 });
  }
  if (!REPORT_REASONS.includes(reason)) {
    return Response.json({ error: "Choose a valid reason" }, { status: 400 });
  }
  if (details.length > 500) {
    return Response.json({ error: "Details can be at most 500 characters." }, { status: 400 });
  }

  try {
    const db = getMongo().db();

    const reporter = await db.collection("users").findOne({ uid });
    const reporterUsername = reporter.username;

    const target = await db
      .collection("users")
      .findOne({ username: targetUsername }, { collation: { locale: "en", strength: 1 }});
    if (!target) return Response.json({ error: "User not found" }, { status: 404 });
    if (target.uid === uid) {
      return Response.json({ error: "You cannot report yourself." }, { status: 400 });
    }

    await db.collection("reports").insertOne({
      reporterId: uid,
      reporterUsername: reporterUsername,
      reportedId: target.uid,
      reportedUsername: target.username,
      status: "open",
      reason,
      details,
      createdAt: new Date(),
    });

    return Response.json({ ok: true });
  } catch (err) {
    console.error("/api/reports: ", err);
    return Response.json({ error: "Server error." }, { status: 500 });
  }
}
