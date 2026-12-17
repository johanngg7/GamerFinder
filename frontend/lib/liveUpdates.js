import { auth } from "./firebase";

export function liveUpdates(path, onData, onError) {
  let socket;
  let timer;
  let stopped = false;

  async function connect() {
    try {
      const user = auth.currentUser;
      if (!user) {
        return;
      }
      const token = await user.getIdToken();
      if (stopped) {
        return;
      }
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(protocol + "//" + window.location.host + "/live");
      socket.onopen = () => socket.send(JSON.stringify({ path, token }));
      socket.onmessage = (event) => onData(JSON.parse(event.data));
      socket.onclose = () => {
        if (!stopped) {
          onError();
          timer = setTimeout(connect, 2000);
        }
      };
    } catch {
      if (!stopped) {
        onError();
      }
    }
  }

  void connect();
  return () => {
    stopped = true;
    clearTimeout(timer);
    if (socket && socket.readyState < WebSocket.CLOSING) {
      socket.close();
    }
  };
}
