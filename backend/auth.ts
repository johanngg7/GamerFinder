import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

export async function getUser(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];

  if (!token) {
    return null;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;

  if (!projectId) {
    throw new Error("FIREBASE_PROJECT_ID is required.");
  }

  const app = getApps().find((app) => app.name === "[DEFAULT]") ?? initializeApp({ projectId });

  try {
    const user = await getAuth(app).verifyIdToken(token);
    return user;
  } catch (err) {
    if (
      err && typeof err === "object" && "code" in err &&
      (err.code === "auth/argument-error" || err.code === "auth/id-token-expired")
    ) {
      return null;
    }

    throw err;
  }
}

export async function getUid(req: Request) {
  return (await getUser(req))?.uid ?? null;
}