// Deploy script: migrations -> seed -> build -> deploy
// Uses --keep-vars to preserve Cloudflare dashboard env vars (wrangler wipes them by default).
// Using Bun.spawn for wrangler instead of importing from @opennextjs/cloudflare source
// because Bun does not resolve those ESM paths reliably in the CI environment.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse, stringify } from "comment-json";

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

// Generate wrangler.jsonc with correct worker name based on Pages branch
const branch = process.env.CF_PAGES_BRANCH ?? process.env.GITHUB_HEAD_REF ?? "main";
const workerName = branch === "main" ? "beyondlgtm" : `${branch.replace(/\//g, "-")}-beyondlgtm`;

console.log(`\n>>> Generating wrangler config (branch: ${branch}, worker: ${workerName})`);
const wranglerPath = join(process.cwd(), "wrangler.jsonc");
const wranglerConfig = parse(readFileSync(wranglerPath, "utf-8"));
wranglerConfig.name = workerName;
writeFileSync(wranglerPath, stringify(wranglerConfig, null, "\t"));

const r1 = step("Migrating database", ["bun", "scripts/migrate.ts"]);
const r2 = step("Seeding scenarios", ["bun", "scripts/seed-scenarios.ts"]);
const r3 = step("Building for Cloudflare", ["bun", "x", "opennextjs-cloudflare", "build"]);
step("Deploying to Cloudflare Workers", [
  "bun", "x", "opennextjs-cloudflare", "deploy", "--keep-vars",
]);
