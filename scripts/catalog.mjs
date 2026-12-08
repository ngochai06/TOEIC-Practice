import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openDatabase } from "../backend/database.mjs";
import { importCatalog, readCatalog } from "../backend/catalog.mjs";

const [action, file = "-"] = process.argv.slice(2);
const config = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(config)) process.loadEnvFile(config);
if (!["export", "import"].includes(action)) {
  console.error("Usage: node scripts/catalog.mjs <export|import> [file|-]");
  process.exitCode = 1;
} else {
  const db = openDatabase();
  try {
    if (action === "export") {
      const content = JSON.stringify(readCatalog(db), null, 2) + "\n";
      if (file === "-") process.stdout.write(content);
      else writeFileSync(file, content, "utf8");
    }
    else {
      const catalog = JSON.parse(readFileSync(file === "-" ? 0 : file, "utf8").replace(/^\uFEFF/, ""));
      const imported = importCatalog(db, catalog);
      console.log(`Đã lưu ${imported.words.length} mục từ và ${imported.prompts.speaking.length + imported.prompts.writing.length} đề.`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}
