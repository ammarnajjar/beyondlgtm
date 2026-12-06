import { createClient } from "@libsql/client";
import * as fs from "node:fs";
import * as path from "node:path";

const url = process.env.DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.error("ERROR: DATABASE_URL not set.");
  console.error("Available env keys:", Object.keys(process.env).filter((k) => k.includes("DATABASE") || k.includes("TURSO")).join(", ") || "(none)");
  process.exit(1);
}

console.log("Connecting to Turso...");
console.log("DATABASE_URL:", url.replace(/\/\/([^/]+)@/, "//***@").replace(/authToken=[^&]*/, "authToken=***"));
console.log("TURSO_AUTH_TOKEN set:", authToken ? "yes" : "no");

// If authToken is provided, append it to the URL for Turso HTTP API
const finalUrl = authToken ? `${url}${url.includes("?") ? "&" : "?"}authToken=${authToken}` : url;

console.log("Final URL:", finalUrl.replace(/\/\/([^/]+)@/, "//***@").replace(/authToken=[^&]*/, "authToken=***"));

const db = createClient({
  url: finalUrl,
});

// Read the SQL migration file
const migrationPath = path.resolve(__dirname, "../drizzle/0000_create_all_tables.sql");
const sql = fs.readFileSync(migrationPath, "utf8");

if (!sql.trim()) {
  console.error("ERROR: Migration file is empty");
  await db.close();
  process.exit(1);
}

// Split into individual statements and execute
const statements = sql
  .split(";")
  .map((s) => s.trim())
  .filter((s) => s.length > 0);

console.log(`Executing ${statements.length} statements...`);

for (let i = 0; i < statements.length; i++) {
  const stmt = statements[i];
  if (stmt.startsWith("--") || stmt.startsWith("/*")) continue;
  try {
    await db.execute(stmt);
    console.log(`  [${i + 1}] OK: ${stmt.substring(0, 70).replace(/\s+/g, " ").trim()}...`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    // Ignore "already exists" errors (idempotent)
    if (msg.toLowerCase().includes("already exists")) {
      console.log(`  [${i + 1}] SKIP: ${stmt.substring(0, 70).replace(/\s+/g, " ").trim()}...`);
    } else {
      console.error(`  [${i + 1}] FAIL: ${stmt.substring(0, 70).replace(/\s+/g, " ").trim()}...`);
      console.error(`  Full stmt: ${stmt}`);
      console.error(`  Error: ${msg}`);
      await db.close();
      process.exit(1);
    }
  }
}

await db.close();
console.log("Schema synced to Turso.");
