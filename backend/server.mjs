import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
const config = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(config)) process.loadEnvFile(config);
const { default: app } = await import("../dist/server/index.js");
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  try {
    const method = req.method;
    const url = new URL(req.url, "http://" + req.headers.host);
    const init = { method, headers: req.headers };
    if (!["GET","HEAD"].includes(method)) Object.assign(init, { body: req, duplex: "half" });
    const reply = await app.fetch(new Request(url, init), process.env);
    res.writeHead(reply.status, Object.fromEntries(reply.headers));
    res.end(Buffer.from(await reply.arrayBuffer()));
  } catch { res.writeHead(500).end("Internal error"); }
}).listen(port, "127.0.0.1", () => console.log("TOEIC Practice Room http://127.0.0.1:" + port));
