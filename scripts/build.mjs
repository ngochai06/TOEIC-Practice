import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
const assets = {};
async function collect(dir) {
  for (const file of await readdir(path.join(root, "frontend", dir), { withFileTypes: true })) {
    const name = path.posix.join(dir, file.name);
    if (file.isDirectory()) await collect(name);
    else {
      const type = types[path.extname(name)];
      if (!type) throw new Error("Unsupported frontend asset: " + name);
      assets["/" + name] = [type, await readFile(path.join(root, "frontend", name), "utf8")];
    }
  }
}
await collect("");
const api = await readFile(path.join(root, "backend/api.mjs"), "utf8");
const router = await readFile(path.join(root, "backend/router.mjs"), "utf8");
await mkdir(path.join(root, "dist/server"), { recursive: true });
await writeFile(path.join(root, "dist/server/index.js"), api + "\nconst assets = " + JSON.stringify(assets) + ";\n" + router);
