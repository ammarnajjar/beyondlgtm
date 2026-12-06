---
title: "BeyondLGTM - Tech Stack & Infrastructure"
updated: 2026-12-04
status: active
sources: [Architecture-20261203.md, P0/001-P0-Brainstorm.md, P0/002-Master-Plan.md, AGENTS.md]
---
# BeyondLGTM - Tech Stack & Infrastructure

> Complete inventory of every technology, service, library, account, and dependency required to develop and run BeyondLGTM in production.

---

## 1. Quick Reference

| Category | Technology | Provider / Source | Monthly Cost |
|---|---|---|---|
| Frontend Framework | Next.js 16 + Server Components | npm | $0 |
| Runtime | Bun | bun.sh | $0 |
| Hosting | Cloudflare Pages | cloudflare.com | $0 |
| AI Inference Runtime | Cloudflare Workers | cloudflare.com | $5 |
| Database | Turso (LibSQL) | turso.tech | $0 (free), $29 (Developer) |
| ORM | Drizzle ORM | drizzle.team | $0 |
| Authentication | Better Auth (self-hosted) | npm | $0 |
| Email | Resend | resend.com | $0 (3,000 emails/mo free) |
| Payment Processor | Stripe Managed Payments | stripe.com | ~$1.95/transaction |
| AI Model | DeepSeek V4.1 Flash | DeepInfra | ~$0.00028/evaluation |
| AI Provider (Testing) | OpenRouter | openrouter.ai | $0 (free), $10 one-time for credits |
| UI Components | shadcn/ui | shadcn.dev | $0 |
| Styling | Tailwind CSS v4 | tailwindcss.com | $0 |
| Analytics | Cloudflare Analytics | cloudflare.com | $0 |
| Error Tracking | Sentry | sentry.io | $0 (5k errors/mo) |
| Linting | Biome | biomejs.com | $0 |
| Testing (Unit) | Vitest | vitest.dev | $0 |
| Testing (E2E) | Playwright | playwright.dev | $0 |
| CI/CD | GitHub Actions | github.com | $0 |
| Package Manager | Bun | bun.sh | $0 |
| Git Hosting | GitHub | github.com | $0 |
| Domain | Cloudflare Registrar | cloudflare.com | ~€11/yr |

**Total at launch:** ~$5/mo (Workers only; Stripe fees apply per transaction)
**Total at 10k DAU:** ~$234/mo (see Section 17 for full breakdown with Stripe fees)
**Total at 100k DAU:** ~$2,064/mo (see Section 17 for full breakdown with Stripe fees)

---

## 2. Development Environment

### Required Software

| Software | Purpose | Install | Version |
|---|---|---|---|
| Node.js (LTS) | System runtime | `brew install node@20` or nvm | 20.x LTS |
| Bun | Package manager + runtime | `curl -fsSL https://bun.sh/install | bash` | Latest stable |
| Git | Version control | `brew install git` | Latest stable |
| turso CLI | Database management | `brew install tursodatabase/tap/turso` | Latest stable |
| wrangler CLI | Cloudflare Workers management | `npm install -g wrangler` | Latest stable |
| stripe CLI | Webhook local testing | `brew install stripe/stripe/stripe` | Latest stable |

### Local Setup Commands

```bash
# 1. Create project
bun create next-app@latest beyondlgtm --typescript --tailwind --app --src-dir

# 2. Install dependencies
cd beyondlgtm
bun add next react react-dom
bun add -d typescript @types/react @types/react-dom

# 3. Install core libraries
bun add @tanstack/react-query
bun add drizzle-orm @libsql/client better-sqlite3
bun add @better-auth/cli
bun add resend
bun add @stripe/stripe-js stripe
bun add @sentry/nextjs

# 4. Install dev dependencies
bun add -d @biomejs/biome vitest @testing-library/react @testing-library/jest-dom jsdom @playwright/test

# 5. Install Drizzle CLI
bun add -d drizzle-kit

# 5. Initialize shadcn/ui
bunx shadcn@latest init

# 6. Install Turso CLI and create database
# https://docs.turso.tech/cli/installation
turso db create beyondlgtm-db
turso db show beyondlgtm-db --url  # copy to .env.local

# 7. Initialize Cloudflare Workers
wrangler init workers

# 8. Create .env.local
```

### `.env.local` Structure

```bash
# Database
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=turso_...

# Authentication
BETTER_AUTH_SECRET=...
BETTER_AUTH_URL=http://localhost:3000

# Email
RESEND_API_KEY=re_...

# AI Evaluation (local dev)
AI_PROVIDER=local
LOCAL_BASE_URL=http://localhost:8000/v1

# AI Evaluation (testing)
# AI_PROVIDER=openrouter
# OPENROUTER_API_KEY=sk-or-v1-...

# AI Evaluation (production)
# AI_PROVIDER=deepinfra
# DEEPINFRA_API_KEY=df-...

# Payments
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_MP_PUBLISHABLE_KEY=pk_...

# Analytics
# SENTRY_DSN=https://...@...app.sentry.io

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### `.env.local.example` (committed to git, values redacted)

```bash
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=turso_...
BETTER_AUTH_SECRET=your_secret_here
BETTER_AUTH_URL=http://localhost:3000
RESEND_API_KEY=re_...
AI_PROVIDER=local
LOCAL_BASE_URL=http://localhost:8000/v1
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_test_...
NEXT_PUBLIC_STRIPE_MP_PUBLISHABLE_KEY=pk_test_...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 3. Frontend Stack

### Next.js 16 + Server Components

Full-stack React framework. Server Components for data fetching, Server Actions for mutations, static generation for marketing pages.

| Package | Install | Purpose |
|---|---|---|
| `next` | `bun add next` | Framework |
| `react` / `react-dom` | `bun add react react-dom` | UI library |
| `@tanstack/react-query` | `bun add @tanstack/react-query` | Client-side data fetching and caching |

### shadcn/ui + Tailwind CSS v4

Copy-paste component library built on Radix primitives and Tailwind CSS.

| Package | Install | Purpose |
|---|---|---|
| `tailwindcss` (v4) | `bun add tailwindcss@next` | CSS framework |
| `@tailwindcss/cli` | `bun add -d @tailwindcss/cli` | Build-time CSS processing |
| `class-variance-authority` | `bun add class-variance-authority` | Component variant management |
| `clsx` / `tailwind-merge` | `bun add clsx tailwind-merge` | CSS class merging |
| `cmdk` (optional) | `bun add cmdk` | Command palette |
| `react-day-picker` (optional) | `bun add react-day-picker` | Date picker |
| `recharts` (optional, v2+) | `bun add recharts` | Charts for analytics dashboard |

**shadcn/ui components used:**

Button, Card, Input, Textarea, Label, Dialog, Progress, Badge, Skeleton, Separator, Table (not used on mobile), Accordion, Alert, Avatar, Tooltip, DropdownMenu, Tabs, AlertDialog, Command, Sheet, Toast, Collapsible.

### Dark/Light Mode

System preference only (`prefers-color-scheme`). No toggle at launch. Dark mode is the default via Tailwind CSS v4.

---

## 4. Hosting & Runtime

### Cloudflare Pages

Hosts the Next.js application. Server Components, Server Actions, API routes, static files.

| Feature | Configuration |
|---|---|
| Framework | Next.js 16 with Bun |
| Build command | `bun install && bun run build` |
| Build output directory | `.next` (auto-detected) |
| Routing | Next.js App Router |
| Edge runtime | Supported for Server Components |
| Timeout | 10 seconds (hard limit) |
| Free tier | Unlimited bandwidth, unlimited requests |
| Deployment | Git push triggers automatic deploy |

### Cloudflare Workers (Paid: $5/mo)

Handles only the AI evaluation endpoint. 30-second timeout, 10 million requests/month included free.

| Feature | Configuration |
|---|---|
| Runtime | Node.js compatibility (`nodejs_compat`) |
| Timeout | 30 seconds |
| Entry point | `workers/index.ts` |
| Endpoint | `POST /api/evaluate` |
| Configuration | `.wrangler.jsonc` |
| Cost | $5/mo (Plus plan) |
| Free tier | 10 million requests/month |

**Why Workers?** Pages Serverless functions cap at 10 seconds. AI evaluation calls take 2-5 seconds wall clock. Many evaluations would time out on Pages.

---

## 5. Database

### Turso (LibSQL)

SQLite-compatible database with edge reads via libSQL protocol.

| Feature | Configuration |
|---|---|
| Database type | LibSQL (SQLite-compatible) |
| Edge reads | Yes, via libSQL protocol |
| Migrations | `drizzle-kit push` (no migration files) |
| Local development | Embedded SQLite replica (`file:./dev.db`) |
| Free tier | 10 GB storage, 10M reads/month, 1M writes/month |
| Growth tier | Developer plan: $29/mo |
| Scale tier | Scale plan: $59/mo |

**Setup commands:**

```bash
# Install Turso CLI
brew install tursodatabase/tap/turso

# Login
turso auth login

# Create database
turso db create beyondlgtm-db

# Get connection string
turso db show beyondlgtm-db --url

# Get auth token
turso db tokens create beyondlgtm-db
```

**Schema migration workflow:**

```bash
# Apply schema changes to Turso
npx drizzle-kit push

# Generate migration files (optional)
npx drizzle-kit generate

# View schema in browser
npx drizzle-kit studio
```

---

## 6. ORM Layer

### Drizzle ORM

Type-safe query builder with Turso support and native Better Auth adapter.

| Package | Install | Purpose |
|---|---|---|
| `drizzle-orm` | `bun add drizzle-orm` | ORM library |
| `@libsql/client` | `bun add @libsql/client` | Turso client for Drizzle |
| `better-sqlite3` | `bun add better-sqlite3` | Local SQLite client for seed scripts |
| `drizzle-kit` | `bun add -d drizzle-kit` | Schema migrations + schema browser |

**Tables (9 total):**

1. `users` - email, created_at
2. `user_sessions` - per challenge, tracks steps_completed, total_score
3. `user_step_responses` - per step: choice, analysis_text, ai_score, ai_feedback
4. `courses` - slug, title, description, sort_order
5. `challenges` - slug, category, difficulty, course_id, level_number, json_content
6. `packs` - slug, title, price, stripe_mp_product_id, courses_included (JSON)
7. `user_packs` - 90-day expiration window from purchase
8. `user_progress` - composite key (user_id, challenge_id), completed/unlocked/score
9. `email_list` - email, source, created_at

---

## 7. Authentication

### Better Auth (self-hosted)

Magic link authentication via Resend. Zero client bundle. Built by the Resend team, which gives faster Next.js integration.

| Package | Install | Purpose |
|---|---|---|
| `@better-auth/cli` | `bun add @better-auth/cli` | CLI for auth setup |

| Feature | Configuration |
|---|---|
| Auth method | Email magic links |
| Email delivery | Resend |
| Session storage | HTTP-only cookie |
| Session TTL | 15 minutes (magic link), 30 days (active session) |
| Guest sessions | localStorage on client, sync to Turso on sign-up |

**Cloudflare Workers caveat:** Better Auth uses Node.js APIs (`node:crypto`, `AsyncLocalStorage`). Cloudflare requires `nodejs_compat` compatibility flag. Must use factory function pattern, not singleton.

---

## 8. Email Service

### Resend

Transaction email delivery for magic links and purchase confirmations.

| Feature | Configuration |
|---|---|
| Free tier | 3,000 emails/month |
| Paid tier | $20/month at 50,000 emails/month |
| Template format | React Email components |
| Setup | API key only, no DNS configuration needed for MVP |

**Email types:**

1. Magic link authentication email
2. Purchase confirmation / welcome email
3. Pack expiry reminder (v2+)

**Migration path:** Resend to AWS SES when volume exceeds 50K emails/month. Same React Email templates, different API client.

---

## 9. Payment Processing

### Stripe Managed Payments

Merchant of Record. Handles global VAT compliance, checkout UI, license keys, one-time payments.

| Package | Install | Purpose |
|---|---|---|
| `stripe` | `bun add stripe` | Server-side SDK |

| Feature | Configuration |
|---|---|
| Model | Merchant of Record (VAT handled) |
| Checkout | Hosted Stripe checkout page |
| Pricing | ~5% + 50 cents per transaction |
| Effect on EUR 29 | ~$1.95 per transaction |
| Webhook path | `app/api/webhook/route.ts` |
| Webhook verification | HMAC-SHA256 |
| Idempotency | Check `user_packs` for active pack before creating |
| Payouts | Direct Stripe integration |

**Products at launch:**

| Product | Price | Packs Included |
|---|---|---|
| Incident Response Pack | EUR 29 | 1 course |
| Full Access Pack | EUR 49 | All courses |

**Webhook handler flow:**

```
Stripe sends payment.succeeded
  → Verify HMAC-SHA256 signature
  → Check idempotency (existing active pack?)
  → Find user by client_reference_id (user.id)
  → Match Stripe product_id to local pack
  → Create user_pack with expires_at = NOW() + 90 days
  → Send welcome email via Resend
```

**Local testing:**

```bash
stripe login
stripe listen --forward-to localhost:3000/api/webhook
# Copy signing secret to .env.local
stripe trigger payment_intent.succeeded
```

**Fallback:** Paddle (comparable fees ~5% + 50 cents, more mature subscription features). Only use if Stripe Managed Payments does not support the product category.

---

## 10. AI Evaluation Stack

### Provider Adapter Pattern

Three providers, one interface. Environment variable `AI_PROVIDER` selects the active provider.

| Environment | `AI_PROVIDER` | Provider | Model | Rate Limit | Cost |
|---|---|---|---|---|---|
| Local dev | `local` | OpenAI-compatible (localhost:8000) | Any local model | None | $0 |
| Testing | `openrouter` | OpenRouter | `:free` models | 50 req/day free, 1,000/day after $10 purchase | $0 or $10 one-time |
| Production | `deepinfra` | DeepInfra | DeepSeek V4.1 Flash | Per plan limits | ~$0.00028/eval |

### Production Model: DeepSeek V4.1 Flash

Most reliable for rubric-based scoring. 5-1 in head-to-head matchup tournaments. 2.1s average latency. 8/8 valid JSON output.

| Parameter | Value |
|---|---|
| Temperature | 0.3 |
| Max tokens | 300 |
| Input tokens per eval | ~1,200 |
| Output tokens per eval | ~150 |
| Cost per eval | ~$0.00028 |
| Cost per session (3 steps) | ~$0.0006 |
| Prompt caching | Yes (system prompt + rubric are identical per step, ~90% input cost saved) |

### Provider API clients

| File | Purpose |
|---|---|
| `workers/lib/deepinfra.ts` | DeepInfra API client |
| `workers/lib/openrouter.ts` | OpenRouter API client |
| `workers/lib/local.ts` | Localhost OpenAI-compatible client |
| `workers/lib/parse.ts` | JSON parsing + validation of AI response |

### Fallback behavior

If AI evaluation fails (timeout, rate limit, malformed JSON): return `expected_score` from challenge JSON. User sees: "Evaluation unavailable. Based on your choice, here is a baseline score."

---

## 11. Testing & Quality

### Unit / Integration: Vitest

| Package | Install | Purpose |
|---|---|---|
| `vitest` | `bun add -d vitest` | Test runner |
| `@testing-library/react` | `bun add -d @testing-library/react` | Component testing |
| `@testing-library/jest-dom` | `bun add -d @testing-library/jest-dom` | DOM assertions |
| `jsdom` | `bun add -d jsdom` | DOM environment |

**Test suites:**

1. Scenario schema validation (every JSON file in `scenarios/` must match Zod schema)
2. Pack access logic (active pack checks)
3. Challenge runner logic (step progression, scoring)

### End-to-End: Playwright

| Package | Install | Purpose |
|---|---|---|
| `@playwright/test` | `bun add -d @playwright/test` | Browser automation |

**Test suites:**

1. Guest can play free challenge end-to-end
2. Pack required for advanced challenge (paywall)
3. Sign-up flow (magic link, session creation)
4. Progress persistence across page refresh

### Linting: Biome

| Package | Install | Purpose |
|---|---|---|
| `biome` | `bun add -d @biomejs/biome` | Linter + formatter |

```bash
bun run lint         # check
bun run lint:fix     # auto-fix
```

### Build-Time Validation

`scripts/validate-scenarios.ts` validates all JSON in `scenarios/` against Zod schema at build time. Build fails if any file is invalid.

```bash
# Hooked into build command
"build": "bun scripts/validate-scenarios.ts && next build"
```

---

## 12. CI/CD & DevOps

### GitHub Actions

| Workflow | Trigger | Steps |
|---|---|---|
| CI (push to main) | `push` | Checkout → install → validate scenarios → lint → test |

```yaml
# .github/workflows/ci.yml (simplified)
name: CI
on: [push]
jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v1
      - run: bun install
      - run: bun scripts/validate-scenarios.ts
      - run: bun lint
      - run: bun test
```

### Deployment Pipeline

| Step | Platform |
|---|---|
| Git push to main | GitHub |
| Next.js build + deploy | Cloudflare Pages (automatic) |
| Worker deploy | Cloudflare Workers (automatic from Pages) |
| Schema migration | `drizzle-kit push` (runs on deploy) |

**Cloudflare Pages deployment:**

```
GitHub push to main
  → Cloudflare Pages triggers build
  → `bun install && bun run build`
  → `bun scripts/validate-scenarios.ts` (fails if invalid)
  → Deploy to production
  → Cloudflare CDN edge network
```

---

## 13. Monitoring & Analytics

### Sentry (Error Tracking)

| Feature | Configuration |
|---|---|
| Purpose | Error tracking, performance monitoring |
| Free tier | 5,000 errors/month |
| Paid tier | $25/month (Team) |
| Environment var | `SENTRY_DSN` |
| Captures | 500 errors, frontend JS crashes, slow routes, AI evaluation failures |

**Setup:**

```bash
bun add @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
# Creates sentry.client.config.ts, sentry.server.config.ts, sentry.edge.config.ts
```

### Cloudflare Analytics (Traffic)

| Feature | Configuration |
|---|---|
| Purpose | Pageviews, geos, referrers, basic error rates |
| Cost | $0 |
| Data retention | 24 hours (free) |

---

## 14. Content Authoring Tool

### Static Preview HTML

Single file, zero dependencies. Reads JSON from `scenarios/` via `fetch`. Renders evidence cards, choice buttons, text editor, feedback. Auto-reload on save.

| Feature | Value |
|---|---|
| File | `preview-scenario.html` |
| Dependencies | None (pure HTML/CSS/JS) |
| Data source | `fetch('scenarios/001-production-regression.json')` |
| Purpose | Authoring feedback loop (edit JSON → see rendered UI → iterate) |
| Cost | $0 |

---

## 15. Domain & DNS

| Item | Value |
|---|---|
| Domain | beyondlgtm.com |
| Registrar | Cloudflare Registrar |
| Estimated cost | ~€11/year |
| SSL | Automatic via Cloudflare (free) |
| DNS | Cloudflare nameservers |
| CDN | Cloudflare (automatic with Pages) |

---

## 16. Required Accounts

| Service | Account Type | Purpose | Cost |
|---|---|---|---|
| GitHub | Free | Code hosting, CI/CD | $0 |
| Cloudflare | Free | Pages hosting, Workers, Analytics, DNS, SSL | $5/mo (Workers paid) |
| Cloudflare Workers | Plus plan ($5/mo) | 30s timeout for AI endpoint | $5/mo |
| Turso | Free (up to 10k DAU) | Database | $0 → $29/mo at growth |
| Resend | Free | Magic link emails | $0 |
| Stripe | Free | Payment processing, webhooks | ~$1.95/transaction |
| DeepInfra | Free tier | Production AI model | ~$0.00028/eval |
| OpenRouter | Free tier | Testing AI provider | $0 (50 req/day free) |
| Sentry | Free | Error tracking | $0 (5k errors/mo) |
| Cloudflare Registrar | Pay-as-you-go | Domain registration | ~€11/year |

---

## 17. Production Infrastructure Summary

```
User Browser (mobile / desktop)
  ↓ HTTPS (Cloudflare SSL)
Cloudflare Pages (Next.js 16, Server Components)
  ├── Static pages (landing, courses, about) → CDN cache
  ├── Server Actions → Turso (users, sessions, progress, packs)
  ├── API routes → Stripe webhook, auth endpoints
  └── Client Components (ChallengeRunner) → TanStack Query
  ↓ (fetch to Worker for AI evaluation)
Cloudflare Workers ($5/mo, 30s timeout)
  ↓ (API call)
DeepInfra (DeepSeek V4.1 Flash)
  ↓ (structured JSON response)
Workers → Server Action → Client (score + feedback)
  ↓
Turso (LibSQL) - persists progress, sessions, packs, users
  ↓
Resend - sends magic link email, welcome email
Stripe Managed Payments - handles checkout, VAT, webhooks
```

**Monthly cost at launch stages:**

| Stage | DAU | Workers | Turso | Stripe fees (est.) | Total |
|---|---|---|---|---|---|
| MVP | 100 | $5 | $0 | ~$2 | ~$7/mo |
| Validation | 1,000 | $5 | $0 | ~$20 | ~$25/mo |
| Growth | 10,000 | $5 | $29 | ~$200 | ~$234/mo |
| Scale | 100,000 | $5 | $59 | ~$2,000 | ~$2,064/mo |

---

## 18. Vendor Migration Paths

| Vendor | Trigger | Target | Effort |
|---|---|---|---|
| Resend | >50K emails/month | AWS SES | 2-3h (same templates, different client) |
| Stripe MP | If product category unsupported | Paddle | 1-2h (similar webhook structure) |
| Turso | Vendor consolidation need | Cloudflare D1 | Low (same SQLite dialect, same Drizzle) |
| Sentry | >5k errors/month or custom needs | OpenTelemetry | 5-10h (custom traces) |
| DeepInfra | Model discontinuation or price hike | OpenRouter (single-model) | 1-2h (provider switch) |

---

## 19. Troubleshooting: PPR/Cache Components Deadlock on Cloudflare Workers

### Symptom

- Deployed site returns Error 1101 "Worker threw exception" or 500 Internal Server Error
- Cloudflare observability shows ~100ms wall time with `outcome: "exception"`
- No response body generated. All routes hanging.
- Build outputs warning: "Next.js cannot guarantee that Cache Components will run as expected due to the current runtime's implementation of `setTimeout()`"

### Root Cause

Next.js 16 PPR (Partial Prerendering) relies on `setTimeout` behavior for its cache component system. Cloudflare Workers runtime does not fully implement `setTimeout` in the way Next.js expects. This causes the worker to deadlock before it can generate any response.

PPR features affected:
- `cacheComponents: true` (default in Next.js 16)
- `partialPrefetching: true`
- `instant: true/false` in page exports (PPR-specific feature flag)

### Fix

**Always disable PPR features when deploying to Cloudflare Workers:**

1. `next.config.ts`: Set `cacheComponents: false` and `partialPrefetching: false`
2. Page files: Use `export const dynamic = "force-dynamic"` instead of `export const instant = false`

```ts
// next.config.ts
const nextConfig: NextConfig = {
  cacheComponents: false,    // NOT true
  partialPrefetching: false, // NOT true
  // ...
};
```

```ts
// src/app/page.tsx
export const dynamic = "force-dynamic"; // Use this, NOT instant
export default function Home() { /* ... */ }
```

### Why This Tradeoff Is Acceptable

- PPR gives static/ISR rendering for pages. Disabling it forces dynamic server-rendered-on-demand.
- At launch traffic levels (hundreds of DAU), dynamic rendering adds negligible overhead.
- PPR does not work on Cloudflare Workers. There is no partial fix.

### How to Test Locally

```bash
npx opennextjs-cloudflare build
npx wrangler dev --port 8787
curl -s -o /dev/null -w "%{http_code} %{time_total}s" http://localhost:8787/
# Should return 200 in < 1s, NOT hang/timeout
```

---

## 20. Not Included (Out of Scope)

| Item | Reason | When to Consider |
|---|---|---|
| CI/CD pipeline (GitHub Actions only) | Solo founder, 15 hrs/week | Team of 2+ |
| Performance monitoring (Cloudflare only) | Free tier covers MVP | >10k DAU |
| Email deliverability monitoring | MVP volume too low | >10K emails/month |
| A/B testing framework | No traffic to split | >10K DAU, conversion testing |
| CDN custom caching rules | Cloudflare Pages default is adequate | Content-heavy site |
| Multi-region database replication | Turso is edge-distributed already | Global enterprise |
| Native mobile app | Platform friction, not needed | v2+ if analytics show demand |
| Passkey / 2FA | Magic links meet MVP requirement | Security audit requests |
| i18n / multi-language | English-first | International demand |
| B2B features | B2C validation first | Enterprise inquiries |
