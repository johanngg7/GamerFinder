import { ObjectId } from "mongodb";
import { getUid } from "../auth";
import { isBlocked } from "../blocks";
import { getMongo } from "../db";
import type { Party } from "./models";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(req: Request, ctx: { params: Promise<{ partyId: string }> }) {
  try {
    const uid = await getUid(req);
    if (!uid) return Response.json({ error: "Sign in to view this party." }, { status: 401 });

    const { partyId } = await ctx.params;
    if (!ObjectId.isValid(partyId)) {
      return Response.json({ error: "Invalid party ID." }, { status: 400 });
    }

    const party = await getMongo().db().collection<Party>("parties").findOne({ _id: new ObjectId(partyId) });
    if (!party || (party.hostId !== uid && await isBlocked(party.hostId, uid))) {
      return Response.json({ error: "Party not found." }, { status: 404, headers });
    }

    const { _id, ...details } = party;
    return Response.json({ id: _id.toHexString(), ...details }, { headers });
  } catch (err) {
    console.error("Reading the party failed.", err);
    return Response.json({ error: "Could not load this party." }, { status: 500 });
  }
}
