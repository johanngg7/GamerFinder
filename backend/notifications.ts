import type { ClientSession } from "mongodb";
import { isBlocked } from "./blocks";
import { getMongo } from "./db";

type PlayerNotification = {
  _id: string;
  senderId: string;
  recipientId: string;
  kind: string;
  sourceId: string;
  partyId?: string;
  createdAt: Date;
  readAt: Date | null;
};

type NotificationInput = {
  senderId: string;
  recipientId: string;
  kind: string;
  sourceId: string;
  partyId?: string;
};

function notifications() {
  return getMongo().db().collection<PlayerNotification>("notifications");
}

export async function sendPlayerNotification(input: NotificationInput, session?: ClientSession) {
  const { senderId, recipientId, kind, sourceId } = input;
  if (senderId === recipientId) return false;

  const blocked = await isBlocked(senderId, recipientId, session);
  if (blocked) return false;

  const notificationId = JSON.stringify([recipientId, senderId, kind, sourceId]);
  const notification = { ...input, createdAt: new Date(), readAt: null };

  await notifications().updateOne(
    { _id: notificationId },
    { $setOnInsert: notification },
    { session, upsert: true },
  );
  return true;
}
