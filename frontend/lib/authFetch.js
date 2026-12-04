import { auth } from "./firebase";

export async function authFetch(url, init = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in.");

  const token = await user.getIdToken();

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  return fetch(url, {...init, headers});
}