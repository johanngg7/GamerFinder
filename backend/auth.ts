import { cert, getApps, initializeApp } from "firebase-admin/app";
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

  let app = getApps().find((app) => app.name === "[DEFAULT]");
  if (!app) {
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

    if (clientEmail && privateKey && !process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
      app = initializeApp({ projectId, credential: cert({ projectId, clientEmail, privateKey }) });
    } else {
      app = initializeApp({ projectId });
    }
  }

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
