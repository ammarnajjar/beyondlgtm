// Production deploy script: migrations -> seed -> build -> deploy
// Uses --keep-vars to preserve Cloudflare dashboard env vars (wrangler wipes them by default).
// Uses --autoconfig false to bypass OpenNext detection (wrangler would call opennextjs-cloudflare deploy).
// Preview branches are handled by `bun run deploy:preview` (wrangler preview), not this script.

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

// Workers Builds sets WORKERS_CI_BRANCH. CF_PAGES_* only exists on Pages.
const branch =
  process.env.WORKERS_CI_BRANCH ??
  process.env.CF_PAGES_BRANCH ??
  process.env.GITHUB_HEAD_REF ??
  "main";

if (branch !== "main") {
  console.error(
    `Branch "${branch}" is not the production branch. Use "bun run deploy:preview" (wrangler preview) for preview builds.`,
  );
  process.exit(1);
}

step("Migrating database", ["bun", "scripts/migrate.ts"]);
step("Seeding scenarios", ["bun", "scripts/seed-scenarios.ts"]);
step("Building for Cloudflare", ["bun", "x", "opennextjs-cloudflare", "build"]);
step("Deploying to Cloudflare Workers (production)", [
  "bun", "x", "wrangler", "deploy", "--autoconfig", "false", "--keep-vars",
]);
