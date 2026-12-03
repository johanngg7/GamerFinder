import { ObjectId } from "mongodb";
import { getUid } from "../auth";
import { actionInput, joinInput } from "./input";
import { decideRequest, listRequests, sendRequest } from "./requests";

type Ctx = { params: Promise<{ partyId: string; requestId?: string }> };
type Result = { status: number; body: object };
type Run = (pid: ObjectId, uid: string, rid?: string) => Promise<Result>;

async function run(req: Request, ctx: Ctx, fn: Run) {
  try {
    const uid = await getUid(req);
    if (!uid) {
      return Response.json({ error: "Sign in to access join requests." }, { status: 401 });
    }

    const { partyId, requestId } = await ctx.params;
    if (!ObjectId.isValid(partyId)) {
      return Response.json({ error: "Invalid party ID." }, { status: 400 });
    }

    const { status, body } = await fn(new ObjectId(partyId), uid, requestId);
    return Response.json(body, { status });
  } catch (err) {
    console.error("Join request operation failed.", err);
    return Response.json({ error: "Could not process the join request." }, { status: 500 });
  }
}

export function GET(req: Request, ctx: Ctx) {
  return run(req, ctx, listRequests);
}

export function POST(req: Request, ctx: Ctx) {
  return run(req, ctx, async (pid, uid) => {
    const data = joinInput.safeParse(await req.json().catch(() => null));
    if (!data.success) {
      return { status: 400, body: { error: "Choose a platform for the join request." } };
    }

    return sendRequest(pid, uid, data.data.platform);
  });
}

export function PATCH(req: Request, ctx: Ctx) {
  return run(req, ctx, async (pid, uid, rid) => {
    if (!rid || !ObjectId.isValid(rid)) {
      return { status: 400, body: { error: "Invalid join request ID." } };
    }

    const data = actionInput.safeParse(await req.json().catch(() => null));
    if (!data.success) {
      return { status: 400, body: { error: "Choose accept, decline, or cancel." } };
    }

    return decideRequest(pid, new ObjectId(rid), uid, data.data.action);
  });
}
