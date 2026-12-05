# Local Development Guide

Set up the local environment from scratch. No Docker, no cloud dependencies required for development.

## What Runs Locally

| Component | What | How |
|---|---|---|
| Frontend | Next.js server | `next dev` |
| Auth | Magic link login | Better Auth, Resend (prod) or terminal log (dev) |
| AI Evaluation | Local model on `localhost:8000` | Any OpenAI-compatible server |
| Database | SQLite file on disk | Drizzle ORM, no server process |
| Email | Logged to terminal | Mock (no Resend needed) |
| Payments | Stub (all packs accessible) | Stub function (no Stripe needed) |

## Prerequisites

Four things installed on your machine. No running services needed.

### 1. Bun

Runtime and package manager. Faster than Node + npm.

```bash
# Check version
bun --version

# Install via curl
curl -fsSL https://bun.sh/install | bash
```

Next.js 16 supports Bun natively. `bun` replaces both `node` and `npm`.

### 2. Turso CLI

Database attachment tool. Creates the local SQLite file on disk.

```bash
# Check if installed
turso --version

# Install via curl
curl -sSfL https://get.tur.so/install.sh | sh
```

### 3. Local LLM Server (port 8000)

A local model server that exposes an OpenAI-compatible `/v1/chat/completions` endpoint. Any of these work:

| Server | Install | Notes |
|---|---|---|
| LM Studio | [lmstudio.ai](https://lmstudio.ai) | GUI, download and run, exposes server on port 8000 |
| llama.cpp | `pip install llama-cpp-python` then `server` | Lightweight, CLI |
| Anything OpenAI-compatible | Your own setup | Must accept `POST /v1/chat/completions` |

LM Studio is the easiest: download, load a model, click "Start Server" on port 8000. Done.

## One-Time Setup

```bash
# 1. Clone and install
cd beyondlgtm
bun install

# 2. Create local SQLite file

DATABASE_URL will use `file:./turso.db` (local SQLite, no CLI needed).

# 3. Copy environment file
cp .env.local.example .env.local
```

## Environment Variables

`.env.local` controls all configuration:

```bash
# Database
DATABASE_URL=file:./turso.db           # local SQLite file
TURSO_DATABASE_URL=                    # remote URL (leave empty for local)
TURSO_AUTH_TOKEN=                      # remote token (leave empty for local)

# AI (local model, OpenAI-compatible, port 8000)
AI_PROVIDER=local
LOCAL_BASE_URL=http://localhost:8000/v1

# AI (cloud providers, uncomment one for testing/production)
# AI_PROVIDER=openrouter
# OPENROUTER_API_KEY=sk-or-v1-...
# DEEPINFRA_API_KEY=df-...

# Auth
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
BETTER_AUTH_SECRET=change-me-please

# Email (dev mode logs links to terminal instead of sending)
DEV_DISABLE_EMAIL=true

# Payments (dev mode grants all packs)
DEV_STUB_PACKS=true
```

**Key: `DEV_DISABLE_EMAIL=true`** Magic link emails go to terminal. Check your terminal output for the login link.

### Variable Reference

| Variable | Purpose |
|---|---|
| `DATABASE_URL=file:./turso.db` | Path to the local SQLite file. Drizzle connects directly to this file. No server process. |
| `TURSO_DATABASE_URL` | Remote Turso connection string (libsql://). Leave empty for local dev. |
| `TURSO_AUTH_TOKEN` | Turso authentication token for remote database access. Leave empty for local dev. |
| `AI_PROVIDER` | Selects the AI provider: `local`, `openrouter`, or `deepinfra`. Only one active at a time. |
| `LOCAL_BASE_URL` | URL of your local model server. Must expose an OpenAI-compatible `/v1/chat/completions` endpoint. Defaults to `http://localhost:8000/v1`. |
| `OPENROUTER_API_KEY` | OpenRouter API key for testing with free/freemium models. Format: `sk-or-v1-...` |
| `DEEPINFRA_API_KEY` | DeepInfra API key for production AI evaluations. Format: `df-...` |
| `NEXT_PUBLIC_APP_URL` | Public URL of the frontend. Exposed to the browser. Used by Better Auth for cookie scoping and magic link redirects. |
| `BETTER_AUTH_URL` | Base URL for Better Auth trusted origins and magic link generation. Must match the browser's origin. Format: `http://localhost:3000` (dev) or `https://beyondlgtm.com` (prod). |
| `BETTER_AUTH_SECRET` | Secret key for signing Better Auth session cookies. Cryptographically ensures cookies can't be forged. Generate with `openssl rand -hex 32`. |
| `DEV_DISABLE_EMAIL` | When `true`, magic links are printed to the terminal instead of sent via email. No Resend account needed for local dev. |
| `DEV_STUB_PACKS` | When `true`, all packs are accessible without Stripe checkout. No Stripe account needed for local dev. |

## Starting Development

```bash
# Terminal 1: Frontend
next dev

# Terminal 2: Local LLM server (already running on port 8000)
# (LM Studio, llama.cpp, or any OpenAI-compatible server)
```

That's it. Two processes. The database is a file on disk. No other services needed.

## Package Scripts

| Script | Command | Purpose |
|---|---|---|
| `dev` | `next dev` | Start dev server |
| `build` | `bun scripts/validate-scenarios.ts && next build` | Validate scenarios + build |
| `start` | `next start` | Start production server |
| `lint` | `biome check .` | Run Biome linting |
| `lint:fix` | `biome check --write .` | Auto-fix lint issues |
| `test` | `vitest run` | Run Vitest unit/integration tests |
| `test:watch` | `vitest` | Run Vitest in watch mode |
| `test:e2e` | `playwright test` | Run Playwright E2E tests |
| `db:push` | `drizzle-kit push` | Apply schema to local database |
| `db:generate` | `drizzle-kit generate` | Generate migration files |
| `db:seed` | `bun scripts/seed.ts` | Insert initial data (course, challenges, packs) |
| `preview` | `open preview-scenario.html` | Deprecated — use `/dev/preview` in browser instead |

## E2E Testing

Playwright runs browser-level tests against the running dev server. Run before committing:

```
bun run test:e2e
```

This runs 9 smoke tests covering:
- Homepage renders core content
- Login page renders without crashes
- Dev preview loads and renders scenarios
- Dev preview handles invalid JSON
- Dashboard loads
- All routes return non-500 status
- Mobile viewport responsive
- Accessibility heading structure

Tests are in `e2e/explore.spec.ts`. The Playwright dev server uses `reuseExistingServer: true` so it connects to the already-running dev server on port 3000.

Output artifacts (`test-results/`, `playwright-report/`) are gitignored.

## Scenario Preview (Dev Only)

`/preview` — paste any scenario JSON and render the challenge UI instantly. No file saves, no rebuilds.

This is the fastest feedback loop for scenario authoring. Build the UI against real JSON, not mock data.

### How to Use

1. Start dev server: `next dev`
2. Open `http://localhost:3000/dev/preview`
3. Paste JSON into the left panel
4. Click **"Render Scenario"**

The right panel shows the rendered challenge with evidence cards, choice buttons, and analysis textarea.

### What It Supports

All scenario JSON fields:
- Steps with `technical`, `architectural`, and `human` layers
- Evidence items: `metric`, `log`, `alert`, `deployment`, `chart`, `note`
- Choices with `id`, `text`, `expected_score`
- Analysis prompts and AI evaluation rubrics
- Severity levels: `info`, `warning`, `critical` (color-coded)

### Sample JSON

The page ships with a sample scenario. Use it as a template or start fresh.

### Dev-Only

The `dev/` directory gives the URL prefix `/dev/` to make the purpose explicit. A runtime guard (`process.env.NODE_ENV`) returns a blank page in production builds — the route exists in the bundle but is invisible to users. For stricter exclusion, delete `src/app/dev/`.

### Type Definitions

Scenario JSON is validated against TypeScript interfaces in `src/lib/scenario-types.ts`:

- `Scenario` — top-level document (title, category, difficulty, course, level, steps)
- `Step` — single step (layer, title, evidence, choices, ai_evaluation)
- `EvidenceItem` — metric, log, alert, etc.
- `Choice` — selectable option with optional scoring
- `AIEvaluation` — rubric, system prompt, temperature

---

## Seed Data

Run `bun db:seed` to insert initial course, challenge, and pack data into the local database.

```bash
bun db:seed
# → Seeded initial data.
```

This creates:
- **1 course**: "Fundamentals"
- **2 challenges**: "The Production Regression" (level 1), "The Flawed PR" (level 2)
- **2 packs**: "Incident Response Pack" (€29), "Full Access Pack" (€49)

The seed script uses Drizzle ORM with the same `drizzle/schema.ts` definitions as the rest of the codebase. If the schema changes, the seed script updates automatically (same type definitions).

## AI Provider Switching

The codebase supports three providers via one env var:

| Env Var | Model | Use For |
|---|---|---|
| `AI_PROVIDER=local` | Your local model | Prompt engineering, rubric iteration |
| `AI_PROVIDER=openrouter` | Free tier | Scoring quality validation |
| `AI_PROVIDER=deepinfra` | DeepSeek V4.1 Flash | Production |

Switch by changing one line in `.env.local` and restarting.

## Database Workflow

Local development uses an embedded SQLite file (no server process).

```bash
# Apply schema changes to local database
drizzle-kit push

# Inspect local database
turso db shell beyondlgtm-local

# View pending migrations (if any)
drizzle-kit generate
```

The local `.db` file is your development database. It's created by `turso db attach` and managed by Drizzle. No Docker, no running service.

## Login (Magic Link)

Auth uses Better Auth with magic links only — no passwords. In dev, email sending is disabled and you bypass the link entirely with a direct dev-login endpoint.

### Dev Flow (no email needed)

1. Visit `/login` and enter your email
2. Submit the form → POST to `/api/auth/dev-login?email=you@example.com`
3. Better Auth creates/looks up the user, sets an `httpOnly` session cookie
4. Redirected to `/dashboard` — you are signed in

That's it. One click. No terminal, no copy/paste, no email.

### Production Flow

1. Visit `/login` and enter your email
2. Submit the form → POST to `/api/auth/signin/magic-link` with `{ email }`
3. Better Auth generates a token, sends email via Resend
4. User clicks link in email
5. Better Auth validates the token, creates/looks up the user, sets an `httpOnly` cookie
6. User is signed in on the next page load

### Env Required

| Variable | Purpose |
|---|---|
| `BETTER_AUTH_URL=http://localhost:3000` | Base URL used for trusted origins and magic link URL generation |
| `BETTER_AUTH_SECRET` | Secret key for signing session cookies (32 hex bytes) |
| `DEV_DISABLE_EMAIL=true` | Prints magic link URL to terminal instead of sending email |

### Production

Set `BETTER_AUTH_URL` to your production domain (e.g. `https://beyondlgtm.com`). With a valid `RESEND_API_KEY`, emails are sent via Resend and the flow works without terminal interaction.

### Testing Without Email

You do not need Resend or any email service for local development. Just:

1. Enter email → submit
2. Copy link from terminal
3. Paste in browser → signed in

## Payment Testing

With `DEV_STUB_PACKS=true`, the pack access check always returns true during development. All challenges are accessible without Stripe checkout.

The stub is in code:

```typescript
export async function hasActivePack(userId: string) {
  if (process.env.DEV_STUB_PACKS === "true") {
    return true;
  }
  // real query in production
}
```

No Stripe account needed for local development.

## File Structure (Local Files)

```
.env.local           # Your secrets and config (git-ignored)
turso.db             # Local SQLite database (git-ignored)
turso.db-journal     # WAL journal (git-ignored)
```

These three files are the entire local dev state. Delete them and re-run `turso db attach` to reset.

## Troubleshooting

**"Connection refused" on AI endpoint** Make sure your local model server is running on port 8000 and accepts `POST /v1/chat/completions` with OpenAI-compatible JSON format.

**"No database" errors** Run `turso db attach beyondlgtm-local` to create the SQLite file. Then `drizzle-kit push` to apply the schema.

**Email not working** See the Login (Magic Link) section above. Set `DEV_DISABLE_EMAIL=true` in `.env.local`.

**Drizzle push fails** Ensure `DATABASE_URL=file:./turso.db` points to the correct file. The file must exist (created by `turso db attach`).
