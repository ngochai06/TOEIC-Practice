import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const files = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/styles.css": ["styles.css", "text/css; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  "/prompts.js": ["prompts.js", "text/javascript; charset=utf-8"],
  "/storage.js": ["storage.js", "text/javascript; charset=utf-8"]
};

const port = Number(process.env.PORT || 4173);
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, "http://127.0.0.1").pathname;
  const file = Object.hasOwn(files, pathname) ? files[pathname] : null;
  if (!file) {
    response.writeHead(404).end("Not found");
    return;
  }
  try {
    const content = await readFile(new URL("./dist/" + file[0], import.meta.url));
    response.writeHead(200, { "Content-Type": file[1], "Cache-Control": "no-store" }).end(content);
  } catch {
    response.writeHead(500).end("Could not read the requested file");
  }
});
server.listen(port, "127.0.0.1", () => console.log("Local: http://127.0.0.1:" + port));