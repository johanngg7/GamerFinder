import { createServer } from "node:http";
import next from "next";
import { MongoClient } from "mongodb";
import { Server } from "socket.io";

const portIndex = process.argv.indexOf("--port");
let portValue = process.env.PORT;
if (portIndex !== -1) {
  portValue = process.argv[portIndex + 1];
}
if (!portValue) {
  portValue = 3000;
}
const port = Number(portValue);

const hostIndex = process.argv.indexOf("--hostname");
let hostname = "0.0.0.0";
if (hostIndex !== -1) {
  hostname = process.argv[hostIndex + 1];
}
const app = next({ dev: true, dir: "frontend", hostname, port });
await app.prepare();

const server = createServer(app.getRequestHandler());
server.on("upgrade", (request, socket, head) => {
  if (!request.url?.startsWith("/socket.io/")) {
    void app.getUpgradeHandler()(request, socket, head);
  }
});
const io = new Server(server, {
  transports: ["websocket"],
  maxHttpBufferSize: 8192,
  serveClient: false,
  allowRequest: (request, callback) => {
    const origin = URL.parse(request.headers.origin ?? "");
    callback(null, Boolean(origin && origin.host === request.headers.host));
  }
});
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
    for (const socket of io.sockets.sockets.values()) {
      socket.conn.close();
    }
  });
}

io.use((socket, next) => {
  const { path, token } = socket.handshake.auth;
  const chat = typeof path === "string" && /^\/api\/parties\/[a-f\d]{24}\/chat$/i.test(path);
  if ((!chat && path !== "/api/notifications") || typeof token !== "string" || !token) {
    return next(new Error("Unauthorized"));
  }
  next();
});

io.on("connection", (socket) => {
  const { path, token } = socket.handshake.auth;
  const sessionTimer = setTimeout(() => socket.conn.close(), 45 * 60 * 1000);
  let busy = false;
  let pending = false;

  async function refresh() {
    if (!socket.connected) {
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
      if (socket.connected) {
        socket.emit("update", { status: response.status, data });
      }
      if (response.status === 401) {
        socket.disconnect();
      }
    } catch {
      socket.conn.close();
    } finally {
      busy = false;
      if (pending) {
        pending = false;
        void refresh();
      }
    }
  }

  socket.once("disconnect", () => {
    clearTimeout(sessionTimer);
    watchers.delete(refresh);
  });
  watchers.add(refresh);
  watchChanges();
  void refresh();
});

server.listen(port, hostname);
