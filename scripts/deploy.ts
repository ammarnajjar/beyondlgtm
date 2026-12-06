// Deploy script: migrations -> seed -> build -> deploy
// Uses --keep-vars to preserve Cloudflare dashboard env vars (wrangler wipes them by default).
// Using Bun.spawn for wrangler instead of importing from @opennextjs/cloudflare source
// because Bun does not resolve those ESM paths reliably in the CI environment.

const env = { ...Bun.env };

function step(name: string, cmd: string[], opts?: Bun.SpawnOptions): Bun.ExitContext {
  console.log(`\n>>> ${name}`);
  return Bun.spawnSync(cmd, { env, ...opts });
}

const r1 = step("Migrating database", ["bun", "scripts/migrate.ts"]);
if (r1.exitCode !== 0) { console.error(r1.stderr); process.exit(1); }

const r2 = step("Seeding scenarios", ["bun", "scripts/seed-scenarios.ts"]);
if (r2.exitCode !== 0) { console.error(r2.stderr); process.exit(1); }

const r3 = step("Building for Cloudflare", ["bun", "x", "opennextjs-cloudflare", "build"]);
if (r3.exitCode !== 0) { console.error(r3.stderr); process.exit(1); }

const r4 = step("Deploying to Cloudflare Workers", [
  "bun", "x", "opennextjs-cloudflare", "deploy", "--", "--keep-vars",
]);
process.exit(r4.exitCode);
