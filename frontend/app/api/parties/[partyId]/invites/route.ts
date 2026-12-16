import { findAvailablePlatform } from "@backend/availability/availability";
import { postInvite } from "@backend/parties/inviteRoutes";

export function POST(req: Request, ctx: { params: Promise<{ partyId: string }> }) {
  return postInvite(req, ctx, findAvailablePlatform);
}
