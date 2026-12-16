import { getMongo } from "../db";
import { requireAdmin } from "./requireAdmin";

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
