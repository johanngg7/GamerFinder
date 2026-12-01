import { getUid } from "@backend/auth";
import { getMongo } from "@backend/db";
import type { Member, Party } from "@backend/parties/models";

export async function GET(req: Request) {
  try {
    const uid = await getUid(req);
    if (!uid) return Response.json({ error: "Sign in to view your party." }, { status: 401 });

    const client = getMongo();
    const db = client.db();
    const parties = db.collection<Party>("parties");
    const members = db.collection<Member>("activePartyMembers");

    const current = await client.withSession((session) => session.withTransaction(async () => {
      const membership = await members.findOne({ _id: uid }, { session });
      if (!membership) return { party: null, members: [] };

      const party = await parties.findOne({ _id: membership.partyId, status: "open" }, { session });
      if (!party) return { party: null, members: [] };

      const roster = await members.find({ partyId: party._id }, { session }).toArray();
      const { _id, ...details } = party;

      return {
        party: { id: _id.toHexString(), ...details },
        members: roster.map(({ _id, platform }) => ({ userId: _id, platform })),
      };
    }, { readConcern: { level: "snapshot" } }));

    return Response.json(current, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Reading the current party failed.", error);
    return Response.json({ error: "Could not load your party." }, { status: 500 });
  }
}
