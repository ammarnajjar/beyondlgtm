import { defineConfig } from "drizzle-kit";

// Push to DATABASE_URL env var (Turso in production), or local file for dev.
const url = process.env.DATABASE_URL ?? "./dev.db";

export default defineConfig({
  schema: "./src/drizzle/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: { url },
});
