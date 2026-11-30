import { z } from "zod";
import { getUid } from "../auth";
import { createParty } from "./create";
import { partyInput } from "./input";

export async function POST(req: Request) {
  try {
    const uid = await getUid(req);

    if (!uid) {
      return Response.json({ error: "Sign in to create a party." }, { status: 401 });
    }

    const data = partyInput.safeParse(await req.json().catch(() => null));

    if (!data.success) {
      return Response.json(
        { error: "Invalid party details.", fields: z.flattenError(data.error).fieldErrors },
        { status: 400 },
      );
    }

    const { status, body } = await createParty(uid, data.data);
    return Response.json(body, { status });
  } catch (err) {
    console.error("Party creation failed.", err);
    return Response.json({ error: "Could not create the party." }, { status: 500 });
  }
}
