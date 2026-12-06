// Deploy script: migrations -> seed -> build -> deploy
// Uses --keep-vars to preserve Cloudflare dashboard env vars (wrangler wipes them by default).

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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

const r1 = step("Migrating database", ["bun", "scripts/migrate.ts"]);
const r2 = step("Seeding scenarios", ["bun", "scripts/seed-scenarios.ts"]);
step("Building for Cloudflare", ["bun", "x", "opennextjs-cloudflare", "build"]);

// Set worker name from Pages branch env var — MUST be after build (build overwrites wrangler.jsonc)
// Main → "beyondlgtm", feature branches → "feat-p0-2-beyondlgtm"
const branch = process.env.CF_PAGES_BRANCH ?? process.env.GITHUB_HEAD_REF ?? "main";
const workerName = branch === "main" ? "beyondlgtm" : `${branch.replace(/\//g, "-")}-beyondlgtm`;

console.log(`\n>>> Setting worker name: ${workerName} (branch: ${branch})`);
const wranglerPath = join(process.cwd(), "wrangler.jsonc");
const wranglerRaw = readFileSync(wranglerPath, "utf-8");
const updated = wranglerRaw.replace(
  /("name"\s*:\s*)"[^"]*"/,
  `$1"${workerName}"`,
);
writeFileSync(wranglerPath, updated);

step("Deploying to Cloudflare Workers", ["bun", "x", "wrangler", "deploy", "--keep-vars"]);
