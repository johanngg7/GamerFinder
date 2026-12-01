import { ObjectId } from "mongodb";
import { z } from "zod";
import { getUid } from "@backend/auth";
import { decideInvite } from "@backend/parties/invites";

const inviteDecisionInput = z.strictObject({ action: z.enum(["accept", "decline"]) });

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ partyId: string; inviteId: string }> },
) {
  try {
    const uid = await getUid(req);
    if (!uid) return Response.json({ error: "Sign in to respond to a party invitation." }, { status: 401 });

    const { partyId, inviteId } = await ctx.params;
    if (!ObjectId.isValid(partyId)) {
      return Response.json({ error: "Invalid party ID." }, { status: 400 });
    }
    if (!ObjectId.isValid(inviteId)) {
      return Response.json({ error: "Invalid invitation ID." }, { status: 400 });
    }

    const input = inviteDecisionInput.safeParse(await req.json().catch(() => null));
    if (!input.success) {
      return Response.json({ error: "Choose accept or decline." }, { status: 400 });
    }

    const { status, body } = await decideInvite(new ObjectId(partyId), new ObjectId(inviteId), uid, input.data.action);
    return Response.json(body, { status });
  } catch (error) {
    console.error("Party invitation decision failed.", error);
    return Response.json({ error: "Could not respond to the party invitation." }, { status: 500 });
  }
}
