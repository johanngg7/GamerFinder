import { getMongo } from "../db";
import { requireAdmin } from "./requireAdmin";
import { ObjectId } from "mongodb";

export async function GET(req) {
  const { response } = await requireAdmin(req);
  if (response) return response;

  try {
    const db = getMongo().db();
    const reports = await db
      .collection("reports")
      .find({ status: "open" })
      .sort({ createdAt: 1 })
      .toArray();

    return Response.json({
      reports: reports.map((r) => ({
        id: r._id.toString(),
        reporterUsername: r.reporterUsername,
        reportedUsername: r.reportedUsername,
        reporterId: r.reporterId,
        reportedId: r.reportedId,
        reason: r.reason,
        details: r.details,
        status: r.status,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    console.error("/api/admin/reports: ", err);
    return Response.json({ error: "Server error." }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  const { uid, response } = await requireAdmin(req);
  if (response) return response;

  const { reportId } = await params;
  if (!ObjectId.isValid(reportId)) {
    return Response.json({ error: "Invalid report." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ error: "Invalid request" }, { status: 400 });

  const status = body.status;
  if (status !== "resolved" && status !== "dismissed") {
    return Response.json({ error: "Status must be resolved or dismissed." }, { status: 400 });
  }

  let adminNote = body.adminNote;
  if (typeof adminNote !== "string" || adminNote.trim().length > 500) {
    return Response.json(
      { error: "Admin note must be a string of at most 500 characters" },
      { status: 400 },
    );
  }
  adminNote = adminNote.trim();

  try {
    const result = await getMongo()
      .db()
      .collection("reports")
      .updateOne(
        { _id: new ObjectId(reportId), status: "open" },
        { $set: { status, resolvedBy: uid, resolvedAt: new Date(), adminNote } },
      );
    if (result.matchedCount === 0) {
      return Response.json({ error: "Report not found or already closed." }, { status: 404 });
    }

    return Response.json({ ok: true });
  } catch (err) {
    console.error(`/api/admin/reports/${reportId}: `, err);
    return Response.json({ error: "Server error." }, { status: 500 });
  }
}
