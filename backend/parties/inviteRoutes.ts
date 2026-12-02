import { ObjectId } from "mongodb";
import { z } from "zod";
import { getUid } from "../auth";
import { sendInvite } from "./invites";

const inviteInput = z.strictObject({ userId: z.string().min(1).max(128) });

export async function postInvite(
  req: Request,
  ctx: { params: Promise<{ partyId: string }> },
  lookup: Parameters<typeof sendInvite>[3],
) {
  try {
    const uid = await getUid(req);
    if (!uid) return Response.json({ error: "Sign in to invite a player." }, { status: 401 });

    const { partyId } = await ctx.params;
    if (!ObjectId.isValid(partyId)) {
      return Response.json({ error: "Invalid party ID." }, { status: 400 });
    }

    const input = inviteInput.safeParse(await req.json().catch(() => null));
    if (!input.success) {
      return Response.json({ error: "Choose a player to invite." }, { status: 400 });
    }

    const { status, body } = await sendInvite(new ObjectId(partyId), uid, input.data.userId, lookup);
    return Response.json(body, { status });
  } catch (err) {
    console.error("Sending the party invitation failed.", err);
    return Response.json({ error: "Could not send the party invitation." }, { status: 500 });
  }
}
