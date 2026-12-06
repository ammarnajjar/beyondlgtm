/**
 * Push Drizzle schema to Turso (production DB).
 * Uses DATABASE_URL from Cloudflare Pages Environment Variables.
 * Never touches local ./dev.db — that's for development only.
 *
 * Run via: bun scripts/migrate.ts
 */

import { execSync } from "node:child_process";
import { resolve } from "node:path";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("ERROR: DATABASE_URL not set. This script only runs on deploy (production).");
  process.exit(1);
}

console.log("Pushing schema to Turso...");
try {
  execSync(
    `npx drizzle-kit push --dialect sqlite --url "${url}" --schema "${resolve("./src/drizzle/schema.ts")}"`,
    { stdio: "inherit", cwd: resolve(__dirname, "..") }
  );
  console.log("Schema synced to Turso.");
} catch {
  console.error("Schema push failed.");
  process.exit(1);
}
