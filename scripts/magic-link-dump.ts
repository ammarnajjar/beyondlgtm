import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { verification } from "../src/drizzle/schema";

const client = createClient({ url: "file:./dev.db" });
const db = drizzle(client);

const allRows = await db.select().from(verification);
const rows = allRows
  .filter((r) => r.identifier.startsWith("magic-link:"))
  .sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  );

if (rows.length === 0) {
  console.log("No magic-link tokens found.");
  process.exit(0);
}

for (const row of rows) {
  const token = row.identifier.replace("magic-link:", "");
  const email = (() => {
    try {
      return JSON.parse(row.value).email;
    } catch {
      return "(unknown)";
    }
  })();
  const expiresIn = Math.round(
    (row.expiresAt.getTime() - Date.now()) / 1000
  );
  const url = `http://localhost:3000/api/auth/magic-link/verify?token=${token}&callbackURL=/dashboard`;
  console.log(`\nEmail:    ${email}`);
  console.log(`Token:    ${token}`);
  console.log(`Expires:  ${row.expiresAt.toISOString()} (${expiresIn}s left)`);
  console.log(`URL:      ${url}`);
}
