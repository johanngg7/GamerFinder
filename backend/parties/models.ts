import type { ObjectId } from "mongodb";
import type { PartyInput } from "./input";

export type Party = PartyInput & {
  _id: ObjectId;
  hostId: string;
  status: "open" | "closed";
  openSpots: number;
  createdAt: Date;
  updatedAt?: Date;
};

export type Member = {
  _id: string;
  partyId: ObjectId;
  platform?: string;
};
