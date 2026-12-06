import { createClient } from "@libsql/client";

const db = createClient({
  url: "libsql://beyondlgtm-najjarammar.aws-eu-central-1.turso.io",
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const tables = [
  "user_progress",
  "user_step_responses",
  "user_packs",
  "user_sessions",
  "packs",
  "challenges",
  "courses",
  "verification",
  "session",
  "account",
  "user",
];

let dropped = 0;
for (const t of tables) {
  try {
    await db.execute(`DROP TABLE IF EXISTS "${t}"`);
    console.log(`Dropped: ${t}`);
    dropped++;
  } catch (e) {
    console.error(`Error dropping ${t}: ${e.message}`);
  }
}

await db.close();
console.log(`Done. Dropped ${dropped} tables.`);
