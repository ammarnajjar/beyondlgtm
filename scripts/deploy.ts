// Deploy script: migrations -> seed -> build -> deploy
// Uses --keep-vars to preserve Cloudflare dashboard env vars (wrangler wipes them by default).
// Using Bun.spawn for wrangler instead of importing from @opennextjs/cloudflare source
// because Bun does not resolve those ESM paths reliably in the CI environment.

await Bun.spawnSync(["bun", "scripts/migrate.ts"], { stdio: "inherit" });
await Bun.spawnSync(["bun", "scripts/seed-scenarios.ts"], { stdio: "inherit" });
await Bun.spawnSync(["bun", "x", "opennextjs-cloudflare", "build"], { stdio: "inherit" });

// Deploy with --keep-vars to preserve existing dashboard env vars
await Bun.spawnSync(["bun", "x", "opennextjs-cloudflare", "deploy", "--", "--keep-vars"], { stdio: "inherit" });
