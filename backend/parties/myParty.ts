import { getUid } from "../auth";
import { getMongo } from "../db";
import type { Member, Party } from "./models";

export async function GET(req: Request) {
  try {
    const uid = await getUid(req);
    if (!uid) {
      return Response.json({ error: "Sign in to view your party." }, { status: 401 });
    }

    const client = getMongo();
    const db = client.db();
    const parties = db.collection<Party>("parties");
    const members = db.collection<Member>("activePartyMembers");

    const body = await client.withSession((session) => session.withTransaction(async () => {
      const member = await members.findOne({ _id: uid }, { session });
      if (!member) return { party: null, members: [] };

      const party = await parties.findOne({ _id: member.partyId, status: "open" }, { session });
      if (!party) return { party: null, members: [] };

      const roster = await members.find({ partyId: party._id }, { session }).toArray();
      const users = await db.collection<{ uid: string; username?: string }>("users").find(
        { uid: { $in: roster.map((m) => m._id) } },
        { session, projection: { uid: 1, username: 1 } },
      ).toArray();
      const names = new Map(users.map((u) => [u.uid, u.username]));
      const { _id, ...details } = party;

      return {
        party: { id: _id.toHexString(), ...details },
        members: roster.map(({ _id, platform }) => ({ userId: _id, platform, username: names.get(_id) })),
      };
    }, { readConcern: { level: "snapshot" } }));

    return Response.json(body, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    console.error("Reading the current party failed.", err);
    return Response.json({ error: "Could not load your party." }, { status: 500 });
  }
}
