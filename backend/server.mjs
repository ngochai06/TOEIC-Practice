import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openDatabase } from "./database.mjs";
import { createLearningApi } from "./learning-api.mjs";
const config = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(config)) process.loadEnvFile(config);
const { default: app } = await import("../dist/server/index.js");
const port = Number(process.env.PORT || 4174);
const host = process.env.HOST || "127.0.0.1";
const db = openDatabase();
const learning = createLearningApi(db, { secure: process.env.COOKIE_SECURE === "1" });
const server = createServer(async (req, res) => {
  try {
    const method = req.method;
    const url = new URL(req.url, process.env.PUBLIC_ORIGIN || "http://" + req.headers.host);
    const init = { method, headers: req.headers };
    if (!["GET","HEAD"].includes(method)) Object.assign(init, { body: req, duplex: "half" });
    const request = new Request(url, init);
    const reply = await learning(request, req.socket.remoteAddress) ?? await app.fetch(request, process.env);
    res.writeHead(reply.status, Object.fromEntries(reply.headers));
    res.end(Buffer.from(await reply.arrayBuffer()));
  } catch { res.writeHead(500).end("Internal error"); }
});
server.listen(port, host, () => console.log("TOEIC Practice Room http://" + host + ":" + server.address().port));
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => server.close(() => db.close()));
