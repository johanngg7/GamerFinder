import { getUid } from "@backend/auth";
import { pendingInvites } from "@backend/parties/invites";

export async function GET(req: Request) {
  try {
    const uid = await getUid(req);
    if (!uid) return Response.json({ error: "Sign in." }, { status: 401 });

    const invites = await pendingInvites(uid);
    return Response.json({ invites }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Could not load invitations." }, { status: 500 });
  }
}
