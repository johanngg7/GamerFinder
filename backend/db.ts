import { MongoClient } from "mongodb";

let client: MongoClient | undefined;

export function getMongo() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is required.");
  }

  client ??= new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  return client;
}
