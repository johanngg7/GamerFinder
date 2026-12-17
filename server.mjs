import { createServer } from "node:http";
import next from "next";
import { MongoClient } from "mongodb";
import { WebSocketServer, WebSocket } from "ws";

const dev = !process.argv.includes("--production");
const portIndex = process.argv.indexOf("--port");
const port = Number((portIndex === -1 ? process.env.PORT : process.argv[portIndex + 1]) || 3000);
const hostIndex = process.argv.indexOf("--hostname");
const hostname = hostIndex === -1 ? "0.0.0.0" : process.argv[hostIndex + 1];
const app = next({ dev, dir: "frontend", hostname, port });
await app.prepare();

const server = createServer(app.getRequestHandler());
const sockets = new WebSocketServer({ noServer: true, maxPayload: 8192 });
const watchers = new Set();
const mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
const collections = ["partyMessages", "activePartyMembers", "parties", "blocks", "users", "notifications"];
let stream;

function watchChanges() {
  if (stream) {
    return;
  }
  stream = mongo.db().watch([{ $match: { "ns.coll": { $in: collections } } }]);
  stream.on("change", () => {
    for (const refresh of watchers) {
      void refresh();
    }
  });
  stream.on("error", () => {
    const previous = stream;
    stream = null;
    void previous.close().catch(() => {});
    for (const socket of sockets.clients) {
      socket.close(1013);
    }
  });
}

server.on("upgrade", (request, socket, head) => {
  if (request.url !== "/live") {
    if (dev) {
      void app.getUpgradeHandler()(request, socket, head);
    } else {
      socket.destroy();
    }
    return;
  }
  const origin = URL.parse(request.headers.origin ?? "");
  if (!origin || origin.host !== request.headers.host) {
    socket.destroy();
    return;
  }
  sockets.handleUpgrade(request, socket, head, (client) => sockets.emit("connection", client));
});

sockets.on("connection", (socket) => {
  let watcher;
  const authTimer = setTimeout(() => socket.close(1008), 8000);
  const sessionTimer = setTimeout(() => socket.close(1000), 45 * 60 * 1000);

  socket.on("error", () => socket.terminate());
  socket.once("close", () => {
    clearTimeout(authTimer);
    clearTimeout(sessionTimer);
    watchers.delete(watcher);
  });

  socket.once("message", (raw) => {
    clearTimeout(authTimer);
    let input;
    try {
      input = JSON.parse(raw.toString());
    } catch {
      socket.close(1008);
      return;
    }
    const { path, token } = input ?? {};
    const chat = typeof path === "string" && /^\/api\/parties\/[a-f\d]{24}\/chat$/i.test(path);
    if ((!chat && path !== "/api/notifications") || typeof token !== "string" || !token) {
      socket.close(1008);
      return;
    }

    let busy = false;
    let pending = false;
    async function refresh() {
      if (socket.readyState !== WebSocket.OPEN) {
        return;
      }
      if (busy) {
        pending = true;
        return;
      }
      busy = true;
      try {
        const response = await fetch("http://127.0.0.1:" + port + path, {
          headers: { Authorization: "Bearer " + token },
          signal: AbortSignal.timeout(8000)
        });
        const data = await response.json();
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ status: response.status, data }));
        }
        if (response.status === 401) {
          socket.close(1008);
        }
      } catch {
        socket.close(1013);
      } finally {
        busy = false;
        if (pending) {
          pending = false;
          void refresh();
        }
      }
    }

    watcher = refresh;
    watchers.add(watcher);
    watchChanges();
    void refresh();
  });
});

server.listen(port, hostname);
