import { ObjectId } from "mongodb";
import { getUid } from "@backend/auth";
import { leaveParty } from "@backend/parties/leave";

export async function POST(req: Request, ctx: { params: Promise<{ partyId: string }> }) {
  try {
    const uid = await getUid(req);
    if (!uid) return Response.json({ error: "Sign in to leave a party." }, { status: 401 });

    const { partyId } = await ctx.params;
    if (!ObjectId.isValid(partyId)) {
      return Response.json({ error: "Invalid party ID." }, { status: 400 });
    }

    const { status, body } = await leaveParty(new ObjectId(partyId), uid);
    return Response.json(body, { status });
  } catch (err) {
    console.error("Leaving the party failed.", err);
    return Response.json({ error: "Could not leave the party." }, { status: 500 });
  }
}
