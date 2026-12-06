# Deploy CI Runbook

## How Deployments Work

| Pipeline | Trigger | Branch Env Var | Command | Purpose |
|---|---|---|---|---|
| **Pages CI** | Push to feature branch | `CF_PAGES_BRANCH` | `bun run deploy:preview` | Isolated preview worker |
| **Pages CI** | Push to `main` | `CF_PAGES_BRANCH` = `main` | `bun run deploy` | Production worker |
| **Workers Builds** | Preview build | `WORKERS_CI_BRANCH` | `bun run deploy:preview` | Isolated preview worker |
| **Workers Builds** | Production build | `WORKERS_CI_BRANCH` = `main` | `bun run deploy` | Production worker |

## Key Distinction: `CF_PAGES_BRANCH` vs `WORKERS_CI_BRANCH`

- `CF_PAGES_BRANCH` — set by **Cloudflare Pages** CI only.
- `WORKERS_CI_BRANCH` — set by **Cloudflare Workers Builds** CI only (newer pipeline).

The deploy script checks both. If neither is set (e.g. local run), it defaults to `main`.

## Deploy Scripts

```
bun run deploy        # Production: migrations + seed + build + wrangler deploy --autoconfig false
bun run deploy:preview # Preview: build + wrangler preview (uses wrangler.jsonc "previews" block)
```

## `wrangler.jsonc` Structure

- **Top-level config** — production worker. `name: "beyondlgtm"`, all bindings.
- **`previews` block** — preview workers. Does NOT inherit dashboard vars/secrets. Only non-secret bindings that the app needs (services, images). Secrets must be set via `wrangler preview base-config secret put`.

## Known Issue: `WRANGLER_CI_MATCH_TAG` Mismatch

**Symptom:** Deploy fails with: `The name in your wrangler.jsonc file (beyondlgtm) must match the name of your Worker.`

**Root cause:** Wrangler's `verifyWorkerMatchesCITag()` compares a CI-provided match tag (`WRANGLER_CI_MATCH_TAG`) against the worker's tag returned from the Cloudflare API. When the deploy script incorrectly ran `wrangler deploy` on a non-production branch (because `WORKERS_CI_BRANCH` was set but `CF_PAGES_BRANCH` was not), the match tag from the preview build didn't match the production worker's tag.

**Fix:** `scripts/deploy.ts` now checks `WORKERS_CI_BRANCH` first. Non-main branches exit with a clear error directing to `deploy:preview` instead of silently falling through to production deploy.

**Flags used:**

| Flag | Purpose |
|---|---|
| `--autoconfig false` | Bypass OpenNext auto-detection loop (wrangler would call `opennextjs-cloudflare deploy` internally) |
| `--keep-vars` | Preserve Cloudflare dashboard env vars (wrangler wipes them by default) |

## Deployment Checklist

1. **Production (`main`)** — `bun run deploy` (runs in Cloudflare Pages CI automatically)
2. **Preview (feature branch)** — `bun run deploy:preview` (runs in Cloudflare Pages CI automatically)
3. Local — `bun run deploy` runs production path by default (no env vars set → defaults to `main`)

## Preview Worker Notes

- Preview workers get their own URL: `<branch-slug>-beyondlgtm.<subdomain>.workers.dev`
- Preview workers do NOT inherit dashboard variables or secrets
- Non-secret app bindings (services, images) are defined in the `previews` block of `wrangler.jsonc`
- Secrets (DATABASE_URL, BETTER_AUTH_SECRET, etc.) must be set once on the Preview Base:
  ```bash
  bun x wrangler preview base-config secret put DATABASE_URL
  bun x wrangler preview base-config secret put BETTER_AUTH_SECRET
  ```
