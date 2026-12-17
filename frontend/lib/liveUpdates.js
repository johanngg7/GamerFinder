import { io } from "socket.io-client";
import { auth } from "./firebase";

export function liveUpdates(path, onData, onError) {
  const socket = io({
    transports: ["websocket"],
    forceNew: true,
    auth: async (sendAuth) => {
      try {
        await auth.authStateReady();
        const token = await auth.currentUser?.getIdToken();
        sendAuth({ path, token });
      } catch {
        sendAuth({ path });
      }
    }
  });

  socket.on("update", onData);
  socket.on("connect_error", onError);
  socket.on("disconnect", onError);

  return () => {
    socket.removeAllListeners();
    socket.disconnect();
  };
}
