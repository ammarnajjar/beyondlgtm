import { deployCommand } from "@opennextjs/cloudflare/dist/cli/commands/deploy.js";
import { buildCommand } from "@opennextjs/cloudflare/dist/cli/commands/build.js";
import { exitOnWarning } from "@opennextjs/aws/logger.js";

exitOnWarning();

// 1. Run migrations
await Bun.spawnSync(["bun", "scripts/migrate.ts"], { stdio: "inherit" });

// 2. Seed scenarios
await Bun.spawnSync(["bun", "scripts/seed-scenarios.ts"], { stdio: "inherit" });

// 3. Build
await buildCommand({});

// 4. Deploy with --keep-vars to preserve Cloudflare dashboard env vars
//    wrangler deletes dashboard vars on every deploy by default.
//    --keep-vars tells wrangler to leave existing dashboard variables untouched.
await deployCommand({ wranglerArgs: ["--keep-vars"] });
