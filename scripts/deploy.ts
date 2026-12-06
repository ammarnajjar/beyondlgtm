// Deploy script: migrations -> seed -> build -> deploy
// Uses --keep-vars to preserve Cloudflare dashboard env vars (wrangler wipes them by default).
// Uses --autoconfig false to bypass OpenNext detection (wrangler would call opennextjs-cloudflare deploy).
// Uses wrangler preview for feature branches (isolated preview env).
// Uses wrangler deploy for main branch (production).

const env = { ...Bun.env };

function step(name: string, cmd: string[], opts?: Bun.SpawnOptions): Bun.ExitContext {
  console.log(`\n>>> ${name}`);
  const result = Bun.spawnSync(cmd, { env, stdout: "inherit", stderr: "inherit", ...opts });
  if (result.exitCode !== 0) {
    console.error(`\n!!! ${name} failed (exit code ${result.exitCode})`);
    process.exit(1);
  }
  return result;
}

const branch = process.env.CF_PAGES_BRANCH ?? process.env.GITHUB_HEAD_REF ?? "main";
const isMain = branch === "main";

const r1 = step("Migrating database", ["bun", "scripts/migrate.ts"]);
const r2 = step("Seeding scenarios", ["bun", "scripts/seed-scenarios.ts"]);
step("Building for Cloudflare", ["bun", "x", "opennextjs-cloudflare", "build"]);

if (isMain) {
  step("Deploying to Cloudflare Workers (production)", [
    "bun", "x", "wrangler", "deploy", "--autoconfig", "false", "--keep-vars",
  ]);
} else {
  step("Deploying to Cloudflare Workers (preview)", [
    "bun", "x", "wrangler", "preview", "--autoconfig", "false", "--keep-vars",
  ]);
}
