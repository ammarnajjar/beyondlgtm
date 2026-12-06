// Deploy script: migrations -> seed -> build -> deploy
// Uses --keep-vars to preserve Cloudflare dashboard env vars (wrangler wipes them by default).
// Using Bun.spawn for wrangler instead of importing from @opennextjs/cloudflare source
// because Bun does not resolve those ESM paths reliably in the CI environment.

const r1 = await Bun.spawnSync(["bun", "scripts/migrate.ts"], { env: { ...Bun.env } });
if (r1.exitCode !== 0) process.exit(1);

const r2 = await Bun.spawnSync(["bun", "scripts/seed-scenarios.ts"], { env: { ...Bun.env } });
if (r2.exitCode !== 0) process.exit(1);

const r3 = await Bun.spawnSync(["bun", "x", "opennextjs-cloudflare", "build"], { env: { ...Bun.env } });
if (r3.exitCode !== 0) process.exit(1);

// Deploy with --keep-vars to preserve existing dashboard env vars
const r4 = await Bun.spawnSync(["bun", "x", "opennextjs-cloudflare", "deploy", "--", "--keep-vars"], { env: { ...Bun.env } });
process.exit(r4.exitCode);
