import { ObjectId } from "mongodb";
import { getUid } from "@backend/auth";
import { closeParty } from "@backend/parties/close";

export async function POST(req: Request, ctx: { params: Promise<{ partyId: string }> }) {
  try {
    const uid = await getUid(req);
    if (!uid) return Response.json({ error: "Sign in to close a party." }, { status: 401 });

    const { partyId } = await ctx.params;
    if (!ObjectId.isValid(partyId)) {
      return Response.json({ error: "Invalid party ID." }, { status: 400 });
    }

    const { status, body } = await closeParty(new ObjectId(partyId), uid);
    return Response.json(body, { status });
  } catch (err) {
    console.error("Party closure failed.", err);
    return Response.json({ error: "Could not close the party." }, { status: 500 });
  }
}
