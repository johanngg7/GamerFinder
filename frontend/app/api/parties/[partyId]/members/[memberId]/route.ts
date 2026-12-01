import { ObjectId } from "mongodb";
import { z } from "zod";
import { getUid } from "@backend/auth";
import { removePartyMember } from "@backend/parties/leave";

const memberIdInput = z.string().min(1).max(128);

export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ partyId: string; memberId: string }> },
) {
  try {
    const uid = await getUid(req);
    if (!uid) return Response.json({ error: "Sign in to remove a party member." }, { status: 401 });

    const { partyId, memberId } = await ctx.params;
    if (!ObjectId.isValid(partyId)) {
      return Response.json({ error: "Invalid party ID." }, { status: 400 });
    }

    const member = memberIdInput.safeParse(memberId);
    if (!member.success) {
      return Response.json({ error: "Invalid member ID." }, { status: 400 });
    }

    const { status, body } = await removePartyMember(new ObjectId(partyId), uid, member.data);
    return Response.json(body, { status });
  } catch (err) {
    console.error("Party member removal failed.", err);
    return Response.json({ error: "Could not remove the party member." }, { status: 500 });
  }
}
