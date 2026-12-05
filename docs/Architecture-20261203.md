---
title: "BeyondLGTM - Architecture & Tech Stack"
updated: 2026-12-03
status: proposed
sources: [Evaluation-20261201.md, user decisions, web research, architecture challenges]
---
# BeyondLGTM - Architecture & Tech Stack

> Single-source architecture for a solo-founder, bootstrapped product. Every decision justified by comparing alternatives against real requirements. No technology from prior docs is assumed correct.


[architecture diagram](./diagrams/beyondlgtm-system.html)

---

## 0. Requirements

| Constraint | Value |
|---|---|
| Capacity | 15hrs/week, ~166h dev budget for MVP |
| Budget | EUR 300/mo max run rate (target: under EUR 10/mo) |
| Team | Solo founder. No ops experience. |
| Core loop | Visitor plays challenge → AI evaluates free-text → user signs up → buys pack |
| Content model | JSON-defined challenges with Zod validation, 22-25h to author per scenario |
| Auth model | Email magic links (no passwords). Non-authenticated first challenge allowed. |
| Payment model | One-time packs (EUR 29 / EUR 49). 90-day access window. Global customers. |
| AI role | Server-side evaluation of free-text answers. Rubric-based. Requires consistent JSON output. |
| Mobile | **Mobile-first design.** All UI built for mobile screens first. Evidence panels as cards (not tables), chat-bubble messages, single-column layouts. |
| Content pages | Marketing site, course catalog, dashboard. ~80% static, ~20% interactive. |

---

## 1. Frontend Framework

### Decision: **Next.js 16 + Server Components**

### Why not Astro, SvelteKit, or Nuxt?

The "founder knows Astro" factor is real but misleading. This product is an **interactive app** (challenge runner + dashboard + auth flow), not a marketing site with one island. Astro fights you on:

- Shared state between challenge runner and dashboard
- SSR for dynamic routes (requires Node adapter → extra complexity)
- Cross-route progress tracking
- Form handling (no mature equivalent to React Hook Form + Zod)

Next.js on Cloudflare Pages gives:
1. Full-stack in one framework. Server Actions replace most API routes.
2. TanStack Query for client state (progress tracking, session sync).
3. shadcn/ui gives mobile-first, accessible components out of the box.
4. Server Components can query the database directly. No intermediary needed.
5. Largest ecosystem. Every bug has a StackOverflow answer.
6. Unlimited requests, no per-user billing spikes at scale.

**Benefit:** Pages shares Cloudflare's network with Workers (AI endpoint) and Analytics (single provider for the entire stack).

### next.config.ts Configuration

Minimal config. Next.js 16 with Bun:

```typescript
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "beyondlgtm.com",
      },
    ],
  },
  reactStrictMode: true,
};

export default nextConfig;
```

**Fields:**
- `images.remotePatterns` - allows OG image CDN (if using dynamic OG in v2+). Static OG image doesn't need this.
- `reactStrictMode` - default `true` in Next.js 16. No change needed.
- `serverExternalPackages` - not needed. No external packages require edge bundling.

---

## 2. Database

### Decision: **Turso (LibSQL)**

### Why not Cloudflare D1, Supabase, or PlanetScale?

|                       | Turso (chosen)                  | D1                            | Neon (PostgreSQL)       | Supabase                            |
| --------------------- | ------------------------------- | ----------------------------- | ----------------------- | ----------------------------------- |
| SQL dialect           | SQLite-compatible               | SQLite                        | PostgreSQL              | PostgreSQL                          |
| DX                    | CLI + dashboard, Drizzle-native | wrangler CLI + Drizzle config | Neon dashboard          | Supabase dashboard                  |
| Edge reads from Pages | Yes (libSQL protocol)           | Yes (native binding)          | Yes (serverless driver) | No (central Postgres + pooler)      |
| Free tier             | 10GB, 10M reads/mo              | 5GB total, 5M reads/day       | 250MB                   | 500MB                               |
| Over cap behavior     | Monthly cap (predictable)       | Daily hard cap (fail until midnight) | Queries fail   | N/A                                 |
| Migrations            | `drizzle-kit` (push + generate) | wrangler d1 + drizzle-kit     | Drizzle                 | Drizzle                             |
| Monthly cost          | $0 (free) + $29 (Developer)     | $0 (included with Workers $5) | $0                      | $6 (Starter plan minimum)           |
| Per-DB cap            | No limit                        | 10GB (paid)                   | N/A                     | N/A                                 |
| Auth integration      | Better Auth + Drizzle native    | Better Auth + Drizzle native  | N/A                     | Built-in, but no native magic links |
| Local development     | Embedded SQLite replica         | wrangler simulated            | Remote only             | Remote only                         |

**Why not Cloudflare D1?** D1 has strong arguments: zero external dependencies, native binding to Pages Functions, and cheaper at low scale. But for a long-running product, the tradeoffs matter:

1. **Daily hard caps are a product stability risk**: D1's 5M reads/day and 100K writes/day are hard limits on the free tier. When hit, queries fail until midnight UTC. A viral moment, press mention, or traffic spike causes silent database errors for 6-12 hours. Turso's 10M reads/mo is a monthly cap, not daily. You see usage go up, you decide whether to scale. Predictable availability beats cheaper cost when the product needs to be available.
2. **Single-threaded writes**: D1 is single-threaded (~200 concurrent writes max). Fine for MVP, but if the product pivots toward collaborative features or batch operations (e.g., corporate training with 500 employees completing a challenge simultaneously), D1 hits its ceiling. Turso handles concurrent writes better.
3. **Cost predictability**: $29/mo fixed database cost vs $5 with variable D1 overage. For a solo founder building a business, knowing monthly burn is critical. Predictable cost at $29/mo is worth the premium.
4. **Operational maturity**: Turso's dashboard lets you see query patterns, usage, connection health, and run ad-hoc queries during debugging. D1 requires wrangler CLI or Cloudflare dashboard, less intuitive for troubleshooting.
5. **Multi-tenancy readiness**: If the product pivots toward B2B, Turso supports database-per-tenant natively.
6. **Compounding DX savings**: `drizzle-kit push` saves 10-15 minutes per migration cycle. That's 200+ cycles over the product's life. The DX gap is a recurring tax, not a one-time cost.
7. **Local embedded replica**: Turso ships an embedded SQLite file for local dev. Instant reads, no wrangler simulation divergence. Better for rapid iteration over years, not weeks.
8. **Vendor consolidation is overstated**: You're already on Cloudflare Pages + Workers. That's 2/4 of the ecosystem. D1's native binding adds ~0-5ms per query, imperceptible when page load is 200ms+. Turso works fine on Cloudflare via libSQL protocol.

**Why not Supabase?** $6/mo minimum, PostgreSQL overhead, no edge-distributed reads, and "built-in auth" does not save dev time for magic links.

**Why not PlanetScale?** Uses Vitess (MySQL-compatible), requires branching for migrations, and shut down its free tier in 2025.

**Verdict: Turso is the better choice for a long-running product.** $24/mo premium over D1 buys: no daily hard caps (predictable availability), concurrent writes (ready for pivot, not just MVP), better operational tooling (debugging, monitoring), multi-tenancy readiness, and compounding DX savings over years. For a solo founder building a business, predictability and reliability are worth the premium.

**Cost at growth stages:**

| Stage | DAU | Database cost | Total fixed cost |
|---|---|---|---|
| MVP | 100 | $0 (free) | ~$5/mo |
| Validation | 1,000 | $0 (free) | ~$5/mo |
| Growth | 10,000 | $29 (Developer) | ~$34/mo |
| Scale | 100,000 | $59 (Scale) | ~$64/mo |

Even at 100k DAU, total cost is well under EUR 300/mo.

**Caveat:** Turso adds an external dependency (vs D1's zero external deps). If vendor consolidation becomes critical, D1 can be switched to later. The migration path is straightforward: same SQLite dialect, same Drizzle ORM, same query patterns.

---

## 3. Backend Runtime

### Decision: **Single platform: Cloudflare (Pages + Workers)**

### Why not a single platform (Pages only)?

Next.js Server Actions handle most operations on Pages: auth flows, challenge loading, session management, guest-to-auth sync. Pages Serverless functions cap at a **10-second hard timeout**. AI evaluation calls take 2-5s wall clock (network latency + model inference + JSON output generation). A 10s cap means:

1. **Most evaluations time out**: Even under ideal conditions (low latency to API, fast model response), 30%+ of calls exceed 10s.
2. **Timeout = 500 error**: Pages returns a 500 to the user. No client-side retry works well. The user sees a broken flow.
3. **No streaming on Pages**: You can't stream the response and update the UI progressively. The user waits for the full result or gets nothing.
4. **Timeout is a platform constraint, not a config knob**: Cloudflare doesn't offer longer timeouts for Pages Serverless functions. Workers Paid plan is the only Cloudflare runtime with 30s.

**Why not increase Pages timeout?** It's not configurable. Cloudflare enforces 10s on Pages Serverless functions regardless of plan.

**Why not defer to a queue?** A queue-based approach (enqueue → background worker → poll for status) adds: queue infrastructure, a background processor, a polling endpoint for the client to check completion. For a solo founder, that's 2-3h of extra plumbing. A synchronous Worker endpoint is simpler and the 30s timeout is adequate for DeepSeek V4.1 Flash.

**Why not run AI calls from the Next.js frontend?** That would expose the API key to the browser. A server endpoint is the only secure option.

A thin Cloudflare Worker handles only the AI evaluation endpoint:

- Paid plan $5/mo for 30s timeout
- 10M requests/month included (free tier)
- Single endpoint (`POST /api/evaluate`): receives challenge data + rubric, calls DeepSeek V4.1 Flash via DeepInfra, returns structured JSON evaluation (~50 lines of code)
- Everything else runs as Next.js Server Actions on Pages (free tier covers MVP)

**Why not a VPS?** Cheaper VPS options exist (Hetzner $2.50/mo, OVH $4.54/mo), but they add DevOps burden: server management, security patches, scaling. Solo founder with 15hrs/week is not the time to manage Linux servers.

**Why not run AI calls from Pages Serverless functions?** DeepSeek V4.1 Flash via DeepInfra takes 2-5s wall clock. Pages Serverless has a 10-second hard timeout. While some calls might succeed, many would fail with 500 errors at the boundary. A Worker with a 30s timeout gives headroom.

**Why DeepInfra?** Direct API to DeepSeek V4.1 Flash. No intermediary, no 5.5% markup, lowest available token pricing. We've already decided on the model. OpenRouter adds a routing layer and markup on a single-model setup. If we need a different model later, the switch takes 1-2 hours of API client work.

---

## 4. Authentication

### Decision: **Better Auth with magic links (via Resend)**

### Why not Clerk, Custom Auth, or Auth.js?

| | Better Auth | Clerk | Custom (jose) | Auth.js (v4) | Lucia |
|---|---|---|---|---|---|
| Setup time | 2-3h | 30min | 4-6h | 3-4h | **Deprecated (Mar 2025)** |
| Magic links | Built-in | Built-in (email) | Manual | Built-in | Built-in |
| Guest sessions | localStorage on client | Requires workaround | localStorage on client | Requires workaround | Requires workaround |
| Client bundle | ~0 (server library) | ~40KB | ~0 | ~0 | ~0 |
| Cost | Free (self-hosted) | Free 10k MAU, $25/mo after | Free | Free | N/A (deprecated) |
| 2FA/Passkeys | Plugin | Built-in | Manual | Experimental only | Manual |
| Cloudflare fit | Good (official guide) | Works (external) | Excellent (Web Crypto) | Limited | Limited |

Lucia is deprecated. Auth.js (NextAuth) v5 remains in beta after 4 years (5.0.0-beta.32); stable v4.24.15 is in maintenance mode. Security maintenance transferred to the Better Auth team in September 2025. Clerk's convenience comes with a 40KB client bundle and per-user pricing at scale. Custom auth with jose reinvents Better Auth.

Guest sessions don't need a server library. Store progress in localStorage on the client. Sync to the database on sign-up via a `syncToServer()` method. Better Auth handles the authenticated path: magic links, cookies, sessions, all tested in production by thousands of apps.

**Cloudflare Workers caveat:** Better Auth uses Node.js APIs (`node:crypto`, `AsyncLocalStorage`). Cloudflare requires `nodejs_compat` compatibility flag (available from compatibility date `2026-08-04`). Must use a factory function pattern instead of singleton. D1 binding changes per invocation, singletons silently break on Workers. Export a factory, not a singleton.

**Cost:** Zero. Better Auth is self-hosted, MIT-licensed. Vercel acquired Better Auth in July 2026, which adds investment and tighter Next.js integration. Being owned by the Next.js company is a net positive: faster feature alignment, more contributors. It is not a managed service. You run it yourself, same as before the acquisition.

**2026 market context:** Better Auth stable 1.7.5, 21M weekly npm downloads (vs Auth.js 9M). Vercel owns both Better Auth and Next.js (via security maintenance transfer in Sept 2025). Auth.js v5 still beta after 4 years. Better Auth is the clear winner for new projects in 2026.

---

## 5. ORM Layer

### Decision: **Drizzle ORM**

### Why not Prisma, Kysely, or raw SQL?

|                        | Drizzle (chosen)        | Prisma 7          | Kysely              | Raw SQL           |
| ---------------------- | ----------------------- | ----------------- | ------------------- | ----------------- |
| Bundle size            | ~7KB                    | ~600KB (WASM)     | ~25KB               | ~0                |
| Cold start (Pages)     | ~20-50ms                | ~80-100ms         | ~10-20ms            | ~10ms             |
| Migrations             | `drizzle-kit` (push + generate) | `prisma migrate` | None (external tool) | Manual SQL files  |
| Schema definition      | TypeScript DSL          | `.prisma` schema  | TypeScript interfaces | SQL files       |
| Better Auth adapter    | Native                  | Native            | None (manual wiring) | Manual wiring     |
| Edge runtime support   | Native                  | WASM (works, heavy) | Native            | N/A (requires driver) |
| Type safety            | Full (schema-derived)   | Full (generated client) | Full (interface-derived) | None          |
| "Magic" factor         | Low (reads like SQL)    | Higher (.include auto-relations) | None | None          |

**Why not Prisma?** Prisma's biggest strengths are its migration UI, Prisma Studio, and `.include` for relation loading. BeyondLGTM has no complex relations. The schema is mostly flat inserts and selects (8 tables, no N+1 queries). The 600KB bundle and slower cold start on Pages Serverless are real disadvantages with zero offsetting benefit. Prisma 7's WASM engine is better than v6 but still 80x larger than Drizzle.

**Why not Kysely?** Kysely is the best pure query builder. Type inference from existing schema is unmatched, and it produces exact SQL with zero overhead. But it doesn't handle migrations, schema evolution, or seeding. You'd need a separate migration tool (flyway, node-migrate, custom scripts). That's 2-3 hours of extra tooling setup for a solo founder. Drizzle's `drizzle-kit` covers migrations + schema + studio in one tool.

**Why not raw SQL?** For ~8 simple tables, raw SQL is viable. But Better Auth requires a Drizzle (or Prisma) adapter for session management. Wiring that manually adds auth complexity to a project where auth is already a side concern. Drizzle saves that effort.

**Why Drizzle for Turso?** Turso has first-class Drizzle support. `drizzle-kit push` applies schema changes directly to Turso without writing SQL. Schema is defined in TypeScript, migrations are generated automatically. Better Auth has a native Drizzle adapter: session queries are handled out of the box.

**Verdict: Drizzle is the right choice.** `drizzle-kit` for zero-SQL migrations, native Better Auth adapter, 7KB bundle for edge, and a query API that reads like SQL with TypeScript safety. For a solo founder with 15hrs/week, the migration tooling saves 2-3h compared to wiring it manually.

### Schema Change Policy

`drizzle-kit push` applies schema changes directly to Turso. There are no migration files, no rollback SQL, and no versioned migrations. This means a schema change is **irreversible** in the database layer. There is no "undo."

For BeyondLGTM, rollback is not needed if schema changes follow one rule: **be backwards-compatible.**

**The failure scenario:**

```
Step 1:  git push → CI → `drizzle-kit push` → adds column `user_id` on Turso
Step 2:  bug in code, revert to previous commit on Cloudflare dashboard
Step 3:  old code reads from Turso, but Turso has the new column
```

Two failure modes:

1. **Writing:** old code inserts without the new column. Fails if the column is `NOT NULL`.
2. **Reading:** old code does `SELECT *` and accesses columns by position. New column shifts everything. Possible with raw SQL or if you're not careful.

**The guarantee: all schema changes must be backwards-compatible.**

| Change | Compatible? | Reason |
|---|---|---|
| Add column, nullable | **Yes** | Old code ignores it, inserts work |
| Add table | **Yes** | Old code never queries it |
| Add index | **Yes** | No schema change visible to queries |
| Add column, NOT NULL | No | Old code inserts fail |
| Change column type | No | Old code expects old type |
| Drop column | No | Old code inserts/selects fail |
| Rename column | No | Treated as drop+add by Drizzle |

**Implementation rules:**

1. **Add columns nullable.** Enforce `NOT NULL` only after you are confident the old code version will not run.

```typescript
// Good: old code never breaks
schema.users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull(),
  created_at: timestamp('created_at').defaultNow(),
  last_score: integer('last_score'),          // nullable
  display_name: text('display_name'),         // nullable
})
```

2. **Never drop columns.** Mark as unused in code (rename variable in TypeScript). Clean up after at least one full cycle.

3. **Never change column types.** If you need a different type, add a new column, migrate data, deprecate the old one, then drop.

4. **Use named columns in queries.** Avoid `SELECT *` to prevent position-based column access.

```typescript
// Safe: explicit column names
db.select({ id: users.id, email: users.email }).from(users)

// Risky: new columns in result set
db.select().from(users)
```

5. **One schema change per commit.** Each change should be independently rollbackable. If a migration file exists, rollback becomes a `git revert` + `drizzle-kit push` rollback.

**Gradual rollout for changes that need data transformation:**

```
Commit N:   ADD new_column (nullable)
Commit N+1: ADD new_column (NOT NULL) + backfill default values
Commit N+2: Update code to use new_column, remove old_column references
Commit N+3: DROP old_column (after verifying old code is gone)
```

Three commits, each independently rollbackable. Old column stays around during the transition.

**Why this works for BeyondLGTM:**
- 8 flat tables, mostly inserts and selects
- No batch jobs that transform existing data
- No compliance requirements mandating point-in-time recovery
- Customers at this stage are testing free challenges - if something goes wrong for a few hours, it affects a handful of users
- `SENTRY_DSN` catches 500 errors immediately
- Cloudflare Pages rollback button (one click) reverts code to the previous deploy

---

## 6. Payment Processor

### Decision: **Stripe Managed Payments**

### Why not Stripe Standard, Lemon Squeezy, or Paddle?

For one-time digital product sales with global VAT handling, a **Merchant of Record is essential**. Stripe Standard puts VAT compliance on the founder. For a solo founder selling to 30+ countries, this is a compliance nightmare.

**Lemon Squeezy sunset:** New registrations closed November 16 2026. All processing payments cease March 31 2027. Migration toolkit launches December 2 2026. Starting on Lemon Squeezy today means migrating to Stripe Managed Payments within months. Duplicate setup, no benefit. **Not a viable choice for new products.**

Stripe Managed Payments:
- GA April 22 2026. Built from Lemon Squeezy codebase. Same MoR model.
- Legal seller shows as "LemonSqueezy Sold through Link, LLC" on customer invoices.
- Effective fee on EUR 29: ~5% + 50¢ = ~$1.95 per transaction.
- Same dashboard paradigm, hosted checkout, affiliates, license keys.
- Direct Stripe integration for payouts and reconciliation.

Paddle is a fallback MoR with comparable fees (~5% + 50¢) and more mature subscription features. Use if Stripe Managed Payments does not support your product category at launch.

At 20 transactions/month (EUR 29 each), fees are ~$95 vs ~$16 without MoR. The $79/month MoR premium buys VAT registration, filing, and collection across 30+ countries. Worth it for a solo founder.

**Caveat:** Stripe Managed Payments is newer than Lemon Squeezy's decade on the market. API surface and documentation are still maturing. Monitor Stripe's changelog for edge cases with digital product license key workflows and webhook reliability.

---

## 7. AI Model

### Production Decision: **DeepSeek V4.1 Flash via DeepInfra**

| Model | Input ($/1M) | Output ($/1M) | Per evaluation | Reliability |
|---|---|---|---|---|
| DeepSeek V4.1 Flash (DeepInfra) | $0.11-0.14 | $0.33-0.42 | ~$0.00028 | **High** (5-1 in 32 matchup tournament) |
| GPT-6 Luna | $0.10 | $0.50 | ~$0.00022 | Medium (3-5 in tournament; loses on judgment calls) |
| Claude Haiku 5.5 | $0.10 | $0.50 | ~$0.00022 | Medium (3-3; guesses vendor names from email domains) |

DeepSeek V4.1 Flash is:
- **Most reliable for scoring rubrics**: 5 wins, 1 loss in 32 head-to-head matchups across 8 real-world extraction tasks (LLMTest Lab, Dec 2 2026)
- **Fastest** at 2.1s average latency (vs 2.5s Luna, 8.2s Qwen 3.8 Flash)
- **Lowest cost at quality tier**: prompt caching works with the same system prompt + rubric pattern
- **8 of 8 valid JSON** across all evaluated models: structured output is a solved problem at this tier

All four models (DeepSeek, Luna, Haiku, Qwen) returned 8/8 valid JSON in the tournament. The differentiator is **scoring accuracy**, not parsing reliability. DeepSeek won on judgment calls where models disagreed, exactly what rubric-based evaluation requires.

### Three-environment strategy

| Environment | Provider | Model | Rate limit | Purpose |
|---|---|---|---|---|
| **Local dev** | `localhost:8000` | Any local model | None | Prompt engineering, JSON parsing validation, rubric iteration |
| **Testing** | OpenRouter free tier | `:free` models | 50 req/day (free), 1,000/day after $10 purchase | Prompt quality validation with better models than local |
| **Production** | DeepInfra | DeepSeek V4.1 Flash | Per plan limits | Real user evaluations |

**Local dev (`AI_PROVIDER=local`):**
- Calls an OpenAI-compatible endpoint on localhost
- Zero cost, no API key
- 5-10s response time vs 2-5s for cloud models
- Port: `localhost:8000`
- **Limitation:** Local models are weaker at complex rubrics. Validate scoring quality, not just JSON parsing, against OpenRouter or DeepInfra.

**Testing (`AI_PROVIDER=openrouter`):**
- Uses OpenRouter free models or `openrouter/free` router
- Same API surface as production. Drop-in replacement for validation.
- 50 req/day without credits, 1,000/day after one-time $10 purchase
- Useful for scoring quality tests against real challenge data

**Production (`AI_PROVIDER=deepinfra`):**
- DeepSeek V4.1 Flash, the tournament scoring champion
- $0.00028 per evaluation at ~250 tokens per eval
- Prompt caching cuts input cost 90% (system prompt + rubric are identical)

### Provider adapter pattern

Three providers, one interface. Environment variable selects the active provider.

```typescript
// lib/ai/adapter.ts - provider dispatch
const PROVIDER = process.env.AI_PROVIDER || "deepinfra";

interface AIProvider {
  evaluate(rubric: Rubric, userAnswer: string, context: Context): Promise<EvaluationResult>;
}

const providers: Record<string, AIProvider> = {
  local: new LocalProvider(process.env.LOCAL_BASE_URL),
  openrouter: new OpenRouterProvider(process.env.OPENROUTER_API_KEY!),
  deepinfra: new DeepInfraProvider(process.env.DEEPINFRA_API_KEY!),
};

export async function evaluate(
  rubric: Rubric,
  userAnswer: string,
  context: Context
): Promise<EvaluationResult> {
  const provider = providers[PROVIDER];
  if (!provider) return fallbackEvaluation(rubric);
  return provider.evaluate(rubric, userAnswer, context);
}
```

```
# .env.local - local dev
AI_PROVIDER=local
LOCAL_BASE_URL=http://localhost:8000/v1  # local OpenAI-compatible endpoint

# .env.test - OpenRouter free tier
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=sk-or-v1-...

# .env.production - DeepInfra
AI_PROVIDER=deepinfra
DEEPINFRA_API_KEY=df-...
```

### Fallback behavior

If AI evaluation fails (timeout, rate limit, malformed JSON), return deterministic score from `expected_score` in the challenge JSON. The user sees: "Evaluation unavailable. Based on your choice, here's a baseline score."

**Temperature:** 0.3 for consistency (same rubric, same answer → similar score). Local and testing environments should match this.

---

## 8. Email Service

### Decision: **Resend**

### Why not SendGrid or AWS SES?

| | Resend | SendGrid | AWS SES |
|---|---|---|---|
| Free tier | 3,000 emails/mo | 100/day | 62,000/mo (sandbox only) |
| Cost at 50K/mo | $20/mo | $15/mo | $5 |
| Setup | Minutes (API key only) | Hours (SPF, DKIM, warm-up) | Hours (AWS account, sandbox, 24-48h wait, IAM) |
| DX | TypeScript-native API, React Email templates | Verbose legacy API | Minimalist, no type safety, manual bounce handling |

For MVP (magic link emails + purchase confirmations), volume will be <1,000 emails/month. Resend's free tier covers this with room to spare. React Email integration means templates live in the codebase with hot reload. Zero external tooling.

**Migration path:** Resend → AWS SES when volume exceeds 50K/mo and cost savings justify the infrastructure complexity. Same email templates, different API. At 50K/mo: Resend $20 vs SES $5. Saves $15/month, costs 2-3h setup for a solo founder. Not worth it until volume warrants it.

---

## 9. UI Component Library

### Decision: **shadcn/ui + Tailwind CSS**

### Why not MUI, Chakra UI, or raw Tailwind?

| | shadcn/ui | MUI | Chakra UI | Raw Tailwind |
|---|---|---|---|---|
| Approach | Copy-paste, full ownership | npm dependency bundle | npm dependency bundle | Build everything from primitives |
| Accessible | Yes (Radix primitives) | Yes | Yes | Manual |
| Bundle size | Tree-shakeable, per-component | Heavy (~75KB baseline) | Moderate (~50KB) | Minimal |
| AI codegen | Default output (v0, Cursor, Claude Code) | Rare | Rare | Rare |
| Custom branding | Full source control, zero constraints | Theming system | Token system | Unlimited |
| Setup time | ~10 minutes | 30-60 minutes | 20-30 minutes | 10+ hours for same component count |
| Mobile-first | Yes (small-*, md:*, lg:* breakpoints) | Yes | Yes | Manual |

shadcn/ui is the default React component system in 2026. It ships 40+ accessible components built on Radix primitives and Tailwind CSS. Components are copied into the project. They are not installed as a dependency. This means zero upgrade conflicts and full source control.

Specific benefits for this project:
- **Cloudflare Pages compatible**: no Node.js dependencies, pure React + Tailwind, works on edge runtime
- **AI codegen native**: v0.dev, Lovable, Cursor, and Claude Code all generate shadcn/ui by default. This accelerates solo development
- **Radix primitives**: accessible out of the box, no WAI-ARIA hand-rolling
- **Zero bundle tax**: only included components ship; no framework overhead
- **Mobile-first by default**: Tailwind CSS small-screen-first utilities (sm:, md:, lg:), shadcn components inherit this. Evidence panels as cards on small screens, grid on desktop. Single-column layouts.
- Saves 20-30h on UI development vs building from scratch

**Stack evolution (2026):** shadcn/ui now supports Tailwind CSS v4, React 19, Next.js 16, and MCP integration for AI coding agents. The component registry expanded with chart components (Recharts-based).

**Migration path:** If the project shifts away from Tailwind, shadcn components can be adapted. This is unlikely. shadcn/ui is the ecosystem standard, not a framework lock-in.

### Dark/Light Mode

Decision: **System preference only at launch.** Respects the user's OS `prefers-color-scheme` setting. No toggle, no localStorage persistence. Dark mode is the default on shadcn/ui with Tailwind v4 - it just works. Adding a toggle is 2-3 hours of work but the UX gain is marginal for a practice tool used in short sessions.

**v2+:** Consider user toggle with localStorage if analytics show users manually changing their system theme frequently.

---

## 10. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js 16 App (Cloudflare Pages)           │
│                                                              │
│  Server Components:                                         │
│  ├── Marketing pages (SSR, zero JS)                         │
│  ├── Course listing                                         │
│  └── Dashboard (auth required)                              │
│                                                              │
│  Server Actions:                                            │
│  ├── Auth flows (magic link creation, session management)   │
│  ├── Challenge loading, session submission                   │
│  └── Guest-to-auth sync on sign-up                          │
│                                                              │
│  API Routes:                                                │
│  └── Stripe Managed Payments webhooks (HMAC-SHA256 verification)      │
│                                                              │
│  Client Components:                                         │
│  └── ChallengeRunner (TanStack Query for state)             │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  Cloudflare Workers (paid, $5/mo)                           │
│  ─── AI Evaluation endpoint only                            │
│  POST /api/evaluate  (DeepSeek V4.1 Flash via DeepInfra, 30s timeout)       │
├─────────────────────────────────────────────────────────────┤
│  Turso (LibSQL) ─── SQLite-compatible database              │
│  ├── Users, sessions, progress, packs, courses, challenges  │
│  └── 10GB free, 10M reads/mo, 1M writes/mo                 │
├─────────────────────────────────────────────────────────────┤
│  Drizzle ORM ─── Type-safe queries to Turso                 │
│                                                              │
│  Better Auth ─── Magic links (via Resend)                   │
│  Resend ─── Transactional emails                            │
│  Stripe Managed Payments ─── Checkout + webhooks (Merchant of Record) │
│  DeepInfra ─── DeepSeek V4.1 Flash with prompt caching              │
│  Cloudflare Analytics ─── Free web analytics                │
└─────────────────────────────────────────────────────────────┘
```

---

## 11. Data Model (MVP)

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id),
    challenge_id INTEGER REFERENCES challenges(id),
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    total_score INTEGER,
    steps_completed INTEGER DEFAULT 0
);

CREATE TABLE user_step_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER REFERENCES user_sessions(id),
    step_number INTEGER NOT NULL,
    choice_id TEXT NOT NULL,
    analysis_text TEXT,
    ai_score INTEGER,
    ai_feedback TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    sort_order INTEGER NOT NULL,
    is_free BOOLEAN DEFAULT 0
);

CREATE TABLE challenges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    course_id INTEGER REFERENCES courses(id),
    level_number INTEGER NOT NULL,
    json_content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE packs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    price INTEGER NOT NULL,
    stripe_mp_product_id TEXT,           -- matches Stripe Managed Payments product
    courses_included TEXT,                -- JSON array of course slugs
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_packs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id),
    pack_id INTEGER REFERENCES packs(id),
    purchased_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME,                  -- 90 days from purchase
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_progress (
    user_id INTEGER REFERENCES users(id),
    challenge_id INTEGER REFERENCES challenges(id),
    completed BOOLEAN DEFAULT 0,
    unlocked BOOLEAN DEFAULT 0,
    score INTEGER,
    completed_at DATETIME,
    PRIMARY KEY (user_id, challenge_id)
);

CREATE TABLE email_list (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    source TEXT,                          -- "free_challenge", "purchase", "landing"
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

**Notes:**
- `json_content` stored in Turso for fast serve. Admin edits JSON files on disk, commits to git, deploys.
- `user_packs.expires_at` enforces the 90-day window. Queries check `expires_at > NOW()` for access grants.
- `stripe_mp_product_id` maps local packs to Stripe Managed Payments products (one product per pack).
- `user_step_responses` stores AI scores and feedback per step. Shown to users after each step.
- `email_list` captures leads separately from users. Non-authenticated users can opt in.

---

## 12. Challenge JSON Format

The JSON defines structure, evidence, choices, and AI evaluation criteria. Validated with Zod at load time. A single wrong field fails the deploy with a clear error. The evaluation prompt is constructed dynamically by the server.

```json
{
  "title": "The Production Regression",
  "category": "incident_response",
  "difficulty": "senior",
  "course": "incident_response_fundamentals",
  "level": 1,
  "steps": [
    {
      "step_number": 1,
      "layer": "technical",
      "title": "Identify the symptoms",
      "evidence": [
        { "type": "metric", "label": "P95 Latency", "before": "180ms", "after": "2.4s" },
        { "type": "log", "timestamp": "09:35", "message": "Application v2.14 deployed" }
      ],
      "choices": [
        { "id": "A", "text": "Check rollback safety, mitigate the regression, and investigate the new query", "expected_score": 10 },
        { "id": "B", "text": "Increase replicas to handle the load and continue monitoring", "expected_score": 4 },
        { "id": "C", "text": "Continue monitoring to gather more data before acting", "expected_score": 3 }
      ],
      "ai_evaluation": {
        "rubric": [
          { "criterion": "Containment first", "description": "Does the response prioritize containing the incident before investigating?", "weight": 3 },
          { "criterion": "Deployment correlation", "description": "Does the response identify the deployment as the likely cause?", "weight": 2 },
          { "criterion": "Data-driven reasoning", "description": "Does the response reference specific metrics (P95, deployment time)?", "weight": 1 }
        ],
        "system_prompt": "You are evaluating an engineer's incident response analysis. Score 0-10 based on the rubric. Be strict: real incidents require decisive action.",
        "temperature": 0.3
      }
    },
    {
      "step_number": 2,
      "layer": "architectural",
      "title": "Reveal the hidden layer",
      "evidence": [
        { "type": "metric", "label": "Connection Pool", "value": "95% utilized" },
        { "type": "metric", "label": "Cache Hit Rate", "before": "92%", "after": "34%" }
      ],
      "choices": [
        { "id": "D", "text": "Investigate the missing database migration and its impact on the cache layer", "expected_score": 10 },
        { "id": "E", "text": "Increase connection pool size and cache TTL", "expected_score": 4 }
      ],
      "ai_evaluation": {
        "rubric": [
          { "criterion": "Root cause chain", "description": "Does the response trace the cache stampede to the missing migration?", "weight": 3 },
          { "criterion": "Bandaid identification", "description": "Does the response recognize that scaling is a temporary fix?", "weight": 2 }
        ],
        "system_prompt": "You are evaluating an engineer's architectural analysis. Score 0-10 based on the rubric."
      }
    },
    {
      "step_number": 3,
      "layer": "human",
      "title": "The leadership layer",
      "evidence": [
        { "type": "stakeholder", "role": "CTO", "priority": "ship major feature next week" },
        { "type": "stakeholder", "role": "Junior Engineer", "priority": "promotion cycle" },
        { "type": "stakeholder", "role": "On-Call Engineer", "priority": "reduce incident frequency" }
      ],
      "choices": [
        { "id": "F", "text": "Address the root cause first, communicate timeline to CTO, mentor the junior engineer privately", "expected_score": 10 },
        { "id": "G", "text": "Push for a fix next sprint and let the on-call engineer handle it", "expected_score": 4 }
      ],
      "ai_evaluation": {
        "rubric": [
          { "criterion": "Technical correctness", "description": "Does the response address the root cause?", "weight": 3 },
          { "criterion": "Team dynamics", "description": "Does the response handle the junior engineer incident constructively?", "weight": 2 },
          { "criterion": "Stakeholder communication", "description": "Does the response address the CTO's timeline expectations?", "weight": 1 }
        ],
        "system_prompt": "You are evaluating a technical leader's judgment under pressure. Score 0-10 based on the rubric. Weight empathy and communication as much as technical correctness."
      }
    }
  ]
}
```

**Key AI design decisions:**
- `temperature: 0.3` for consistency (same rubric, same answer → similar score).
- `system_prompt` is per-step, allowing different evaluation personas.
- `weight` fields guide the AI to weight criteria proportionally.
- `expected_score` is for deterministic fallback if AI evaluation fails.

### Build-Time Scenario Validation

Scenario JSON is validated at **build time**, not runtime. The build step runs a schema validator against every file in `scenarios/`. If any file is invalid, the build fails with a clear, file-specific error message.

```
scenarios/*.json
  ↓
validate-scenarios.ts (runs during `next build`)
  ↓
Zod schema validation on every file
  ↓
✓ all valid → build continues
✗ invalid → console.error(file: line, reason) + process.exit(1) → build exits with error
```

**Why build-time instead of runtime?**

| Factor | Build-time | Runtime |
|---|---|---|
| Failures detected | During development, before deploy | When a user hits a broken endpoint |
| Error message | File-specific, line-precise, shows exactly what's wrong | Generic 500 error, user sees nothing |
| CI/CD safety | Fails the pipeline, blocks bad content from reaching users | Bad content ships, then breaks |
| DX | Immediate feedback, can iterate in preview HTML before committing | Debugging a production crash |

**Implementation:**

```typescript
// scripts/validate-scenarios.ts
import { z } from "zod";
import { readFileSync, readdirSync, existsSync } from "fs";
import { join } from "path";

const StepSchema = z.object({
  step_number: z.number().int().min(1),
  layer: z.enum(["technical", "architectural", "human"]),
  title: z.string().min(1),
  evidence: z.array(z.any()).min(1),
  choices: z.array(z.object({
    id: z.string().length(1),
    text: z.string().min(1),
    expected_score: z.number().min(0).max(10),
  })).min(2).max(5),
  ai_evaluation: z.object({
    rubric: z.array(z.object({
      criterion: z.string().min(1),
      description: z.string().min(1),
      weight: z.number().int().min(1).max(5),
    })).min(1),
    system_prompt: z.string().min(1),
    temperature: z.number().default(0.3),
  }),
});

const ChallengeSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  difficulty: z.enum(["junior", "mid", "senior"]),
  course: z.string().min(1),
  level: z.number().int().min(1),
  steps: z.array(StepSchema).min(1),
});

const scenariosDir = join(process.cwd(), "scenarios");
const files = existsSync(scenariosDir)
  ? readdirSync(scenariosDir).filter(f => f.endsWith(".json"))
  : [];
const errors: string[] = [];

for (const file of files) {
  const raw = readFileSync(join(scenariosDir, file), "utf-8");
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    errors.push(`${file}: invalid JSON - ${e.message}`);
    continue;
  }

  const result = ChallengeSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues.map(i =>
      `${i.path.join(".")}: ${i.message}`
    ).join(", ");
    errors.push(`${file}: ${issues}`);
  }
}

if (errors.length > 0) {
  console.error("\n=== Scenario Validation Failed ===\n");
  errors.forEach(e => console.error(e));
  console.error("\nFix the above and rebuild.\n");
  process.exit(1);
}

console.log(`Validated ${files.length} scenario(s).`);
```

**Hook into Next.js build:**

```json
{
  "scripts": {
    "build": "bun scripts/validate-scenarios.ts && next build"
  }
}
```

**Validation errors produce output like:**

```
=== Scenario Validation Failed ===

003-bad-scenario.json: steps[2].step_number: expected number, got string
003-bad-scenario.json: steps[2].choices: array must contain at least 2 elements

Fix the above and rebuild.
```

**Developer workflow:**

1. Edit JSON in `scenarios/`
2. Preview in `preview-scenario.html` (instant visual feedback)
3. Commit JSON
4. Push to trigger deploy → `next build` validates → succeeds or fails
5. If failed, fix in editor, preview again, commit fix

### Runtime Scenario Loading

Scenarios are served via **cached server-side read**. Since content is authored on disk and not user-generated, the server reads the JSON once at module load time, caches it in memory, and serves from cache. A rebuild triggers a re-read.

```typescript
// lib/json.ts - reads scenarios from disk
import { readFileSync } from "fs";
import { join } from "path";

// Module-level cache - reads once, serves forever
const _cache: Record<string, unknown> = {};

export function loadScenario(slug: string): unknown {
  if (slug in _cache) return _cache[slug];
  const raw = readFileSync(
    join(process.cwd(), "scenarios", `${slug}.json`),
    "utf-8"
  );
  const parsed = JSON.parse(raw);
  _cache[slug] = parsed;
  return parsed;
}
```

**Why cached server-side read?**
- Static import limits dynamic routing (can't import by slug at runtime)
- Reading on every request adds I/O overhead with no freshness benefit
- Cached read gives O(1) serve time, zero I/O after initial load
- Rebuild triggers re-read automatically (module reload)

### OG Image / Social Sharing

Decision: **Static OG image at launch.** One `public/og-image.png` file. Simple, zero dependencies, zero runtime cost. Dynamic per-challenge OG images use `@vercel/og` or `satori` in v2+.

---

## 13. Linting

Biome replaces ESLint + Prettier with one tool. Rust-based, zero config, fastest option.

```bash
bun add -d biome
```

A `biome.json` is created. Add a script to `package.json`:

```json
{
  "scripts": {
    "lint": "biome check .",
    "lint:fix": "biome check --write ."
  }
}
```

The CI step runs `bun lint` (Biome) and `bun test` (Vitest). Local workflow: `bun run lint:fix` to auto-fix what can be fixed.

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

| Factor | Biome | ESLint + Prettier |
|---|---|---|
| Setup | One install, zero config | 10+ config files, 5+ plugins |
| Speed | ~100ms | ~1-3s |
| Lint | Native | Via config |
| Format | Built in | Needs Prettier |
| Dependencies | One package | 15+ packages |

---

## 14. Testing Strategy

### Unit and Integration - Vitest

Vitest runs natively in Bun. Zero config for Next.js 16. Works with `@testing-library/react` for component assertions.

```bash
bun add -d vitest @testing-library/react @testing-library/jest-dom jsdom
```

### End-to-End - Playwright

Gold standard for browser automation. Tests real user flows: sign up, play challenges, purchase packs. Runs in Chromium, Firefox, WebKit.

```bash
bun add -d @playwright/test
```

### What to Test

Solo founder, 15 hrs/week. Only test what breaks the product if it's wrong.

**Scenario schema validation (Vitest)**

Validates that every scenario file matches the required structure. Fast, deterministic.

```typescript
// tests/scenario-validation.test.ts
import { describe, it, expect } from "vitest";
import { ChallengeSchema } from "@/lib/scenarios";

describe("ChallengeSchema", () => {
  it("rejects missing required fields", () => {
    const result = ChallengeSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it("accepts valid challenge structure", () => {
    const result = ChallengeSchema.safeParse(validScenario);
    expect(result.success).toBe(true);
  });
});
```

**Pack access logic (Vitest)**

```typescript
// tests/pack-access.test.ts
describe("hasActivePack", () => {
  it("returns true in development", () => { /* stub */ });
  it("queries user_packs in production", () => { /* verify DB query */ });
});
```

**Challenge runner E2E (Playwright)**

```typescript
// tests/e2e/challenge-flow.spec.ts
import { test, expect } from "@playwright/test";

test("guest can play free challenge", async ({ page }) => {
  await page.goto("/challenge/production-regression");
  await expect(page.locator("h1")).toContainText("Production Regression");
  await page.getByRole("button", { name: "Check rollback safety" }).click();
  await expect(page.locator("h2")).toContainText("Feedback");
});

test("pack required for advanced challenge", async ({ page }) => {
  await page.goto("/challenge/advanced-scenario");
  await expect(page.getByText("Purchase a pack")).toBeVisible();
});
```

### Dev Workflow

```bash
# Run all Vitest tests (~2s)
bun test

# Run Playwright E2E tests (~10s)
bunx playwright test

# Run single test file
bun test tests/scenario-validation.test.ts
```

### What NOT to Test

- Individual shadcn/ui components (battle-tested, you're just composing them)
- Edge cases with 99% probability (focus on paths that actually happen)
- Visual styling (layout tested in Playwright viewport tests)

### UI/UX Validation

Functional tests check that features work. They do not check that the product feels good. UI/UX validation is a different category.

| Method | When | Cost | Returns |
|---|---|---|---|
| **Static preview HTML** | Before coding, during authoring | Zero | Does the scenario render correctly? |
| **Lighthouse** | After every UI milestone | Zero | Performance, accessibility, SEO scores |
| **Self-guided usability walk-through** | After each component is built | ~30 min | Can you use it without thinking? |
| **Colleague testing** | After first playable scenario | ~1 hr | Do 2-3 non-dev friends play through and give feedback |
| **Landing page heatmap** | After landing page is live | ~$19/mo (Microsoft Clarity free) | Where do visitors click? Where do they bounce? |

**The reality:** no automated tool can tell you whether a UI feels good. Lighthouse audits performance. Playwright confirms buttons are clickable. Neither answers "does this feel intuitive?" or "is the friction too high?"

For the MVP, the practical loop is:

1. Build the component
2. Use it yourself three times (self-guided walk-through)
3. If it feels awkward, iterate
4. After the first scenario is playable, get 2-3 engineers to try it
5. Watch them play without helping. Note where they hesitate

That is your UX testing. Not tools. Observation.

---

## 15. Guest Session Schema

Guest data stored in `localStorage` as JSON. Structure agreed between frontend and sync logic.

```json
{
  "sessionId": "uuid-v4",
  "currentChallenge": "production-regression",
  "currentStep": 2,
  "steps": {
    "1": {
      "choiceId": "A",
      "analysisText": "The latency spike correlates with the deployment timestamp..."
    },
    "2": {
      "choiceId": "D",
      "analysisText": "The missing migration caused the connection pool to..."
    }
  },
  "startedAt": "2026-12-03T10:30:00Z"
}
```

**Key fields:**
- `sessionId` - generated on first visit, persists across refreshes
- `currentChallenge` - slug of the challenge being played
- `currentStep` - step number (0 means no steps completed yet)
- `steps` - keyed by step number, stores choice + analysis per completed step
- `startedAt` - ISO 8601 timestamp of session creation

**Sync behavior:** On sign-up or sign-in, Server Action reads this localStorage data, inserts into `user_sessions` and `user_step_responses`, then clears localStorage.

---

## 16. Seed Data Strategy

Initial database data is inserted via a Drizzle seed script. No SQL files, no manual dashboard entries.

```typescript
// scripts/seed.ts
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "../drizzle/schema";
import Database from "better-sqlite3";

const db = drizzle(new Database("turso.db"), { schema });

db.insert(schema.courses).values({
  slug: "fundamentals",
  title: "Fundamentals",
  description: "Core engineering judgment scenarios.",
  sortOrder: 1,
});

db.insert(schema.challenges).values([
  { slug: "production-regression", title: "The Production Regression", category: "incident_response", difficulty: "senior", courseId: 1, levelNumber: 1 },
  { slug: "flawed-pr", title: "The Flawed PR", category: "code-review", difficulty: "mid", courseId: 1, levelNumber: 2 },
]);

db.insert(schema.packs).values([
  { slug: "incident-response", title: "Incident Response Pack", price: 2900, coursesIncluded: JSON.stringify(["fundamentals"]) },
  { slug: "full-access", title: "Full Access Pack", price: 4900, coursesIncluded: JSON.stringify(["fundamentals"]) },
]);

console.log("Seeded initial data.");
```

**Run:** `bun scripts/seed.ts` (local) or include in CI for staging environments.

**Why Drizzle seed over SQL file?** Same TypeScript type safety as the schema. Easier to maintain alongside schema changes. One tool instead of two.

---

## 17. Monitoring & Observability

### Tool: Sentry (`@sentry/nextjs`)

Error tracking and performance monitoring. Catches 500 errors, frontend JS crashes, slow routes, and AI evaluation failures. Free tier: 5k errors/month, which is more than enough for the first 10k+ users.

**Setup:**
```bash
bun add @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```
The wizard configures the DSN, creates `sentry.client.config.ts`, `sentry.server.config.ts`, and `sentry.edge-config.ts`.

**What Sentry captures:**
- Unhandled 500 errors in Server Actions and API routes (with full stack trace)
- Frontend JS errors, rejected fetch promises, component crashes
- Slowest routes (p95 latency per endpoint)
- Cloudflare Worker evaluation failures (when the Worker is called from Next.js)

**What Sentry does not capture:**
- Turso query performance (Sentry won't see slow DB queries). Use Turso's built-in dashboard for that.
- Cloudflare Analytics metrics (pageviews, geos, referrers). Keep both: Sentry for errors/latency, Cloudflare for traffic patterns.

**Cost:** $0 up to 5k errors/month. After that, Team plan is $25/mo. At 10k DAU you'll likely still be under the free tier unless something is actively breaking.

**Config:** One env var needed: `SENTRY_DSN`. Add to `.env.local` and `.env.production`.

### Monitoring Decision

**Why not just Cloudflare Analytics?** Cloudflare Analytics is excellent for visitor-level data (pageviews, geos, referrers, basic error rates). But it doesn't show you which route is slow, what the 500 error body was, or where the frontend JS crashed. Sentry fills that gap.

**Why not OpenTelemetry?** Overkill for a solo founder MVP. Sentry gives you 80% of what you need with 20% of the effort. Add OpenTelemetry later if you need custom traces across Cloudflare Pages + Workers + Turso.

**When to add:** Week 1-2, alongside CI and auth setup. It is a one-time configuration. `bun add`, paste DSN, deploy. Zero ongoing maintenance. If you don't add it in foundation, you'll be debugging 500 errors blind until you remember to add it later.

---

## 18. AI Evaluation Architecture

### Prompt construction

```
{system_prompt}

Context: This is step {step_number} of the "{title}" challenge.
Layer: {layer}

Evidence:
{formatted evidence items}

User selected choice: {choice_id}. {choice_text}

User's analysis:
{analysis_text}

Evaluation rubric:
{criterion 1}: {description} (weight: {weight})
{criterion 2}: {description} (weight: {weight})

Return JSON: {"score": 0-10, "feedback": "...", "rubric_breakdown": [{"criterion": "...", "score": 0-10}]}
```

### Error handling

| Failure mode | Handling |
|---|---|
| API timeout (30s) | Return fallback score (`expected_score` from JSON). Log error. |
| API rate limit | Retry with exponential backoff (max 3 retries). |
| Malformed AI response | Log error, return fallback score. |
| No response | Return fallback score. |

### Cost management

| Control | Value |
|---|---|
| Model | DeepSeek V4.1 Flash |
| Temperature | 0.3 |
| Max tokens | 300 |
| Prompt cache | DeepInfra prompt caching (system_prompt + rubric are identical per step) |

**Cost per evaluation:** ~$0.0002 (1,200 input tokens + 150 output tokens).
**Cost per session (3 steps):** ~$0.0006.

---

## 19. API Endpoints

### Auth (Next.js Server Actions)

| Flow | Description |
|---|---|
| User enters email | Server Action generates token, stores in Turso KV, sends magic link via Resend. |
| User clicks link | Server Action validates token, sets HTTP-only cookie, redirects to dashboard. |

### Challenge (Server Actions + Workers)

| Flow | Platform |
|---|---|
| GET `/api/challenge/:slug` | Server Action (Turso) |
| POST `/api/challenge/evaluate` | Cloudflare Worker (DeepSeek V4.1 Flash) |
| GET `/api/session/:id` | Server Action (Turso) |
| POST `/api/session/submit` | Server Action (Turso) |

### Payments (Stripe Managed Payments Webhooks)

| Flow | Description |
|---|---|
| Stripe Managed Payments sends `payment.succeeded` | API Route at `/app/api/webhook/route.ts` |
| Verify signature | HMAC-SHA256 verification |
| **Idempotency guard** | Check `user_packs` for existing active pack. Skip if user already has access. Prevents duplicate packs on Stripe retries. |
| Find user | By `client_reference_id` (user.id, from checkout URL) |
| Match product to pack | `product_id` → local `pack` record |
| Create user_pack | `expires_at = NOW() + 90 days` |
| Send welcome email | Via Resend |

### Guest Sync (Next.js Server Actions)

| Flow | Platform |
|---|---|
| POST `/api/sync` | Server Action - reads localStorage data, inserts into Turso, clears localStorage |

---

## 20. Frontend File Structure

```
src/
  ├── app/
  │   ├── not-found.tsx                    # 404 (App Router convention)
  │   ├── page.tsx                         # Landing page (static, zero JS)
  │   ├── courses/page.tsx                 # Course catalog
  │   ├── challenge/[slug]/page.tsx        # Challenge runner
  │   ├── dashboard/page.tsx               # Progress (auth required)
  │   ├── pricing/page.tsx                 # Pack listing
  │   ├── login/page.tsx                   # Magic link form
  │   ├── about/page.tsx                   # About page (static)
  │   └── api/
  │       ├── auth/[...all]                # Better Auth catch-all
  │       ├── challenge/
  │       │   ├── route.ts                 # Session CRUD (GET/POST)
  │       │   └── submit/
  │       │       └── route.ts             # Submit answer (POST)
  │       ├── sync/route.ts                # Guest-to-auth sync (POST)
  │       └── webhook/route.ts             # Stripe MP webhook (POST)
  ├── components/
  │   ├── ui/                              # shadcn/ui primitives
  │   ├── ChallengeRunner.tsx              # Client component, TanStack Query
  │   ├── EvidencePanel.tsx                # Metric cards, log bubbles
  │   ├── ChoiceSelector.tsx               # Multiple choice buttons
  │   ├── AnalysisEditor.tsx               # Free-text input
  │   ├── FeedbackDisplay.tsx              # Score + AI feedback
  │   ├── CourseGrid.tsx                   # Course listing + progress
  │   ├── PackCard.tsx                     # Pack purchase card
  │   ├── MagicLinkForm.tsx                # Email input
  │   ├── DashboardProgress.tsx            # Progress bar + level grid
  │   └── PaywallModal.tsx                 # Post-free-challenge CTA
  ├── (auth)/
  │   └── layout.tsx                       # Shared auth layout — Navbar + main wrapper
  └── challenge/
      └── [slug]/
          └── layout.tsx                   # Challenge layout — immersive, no nav (W3#13)
  ├── lib/
  │   ├── auth.ts                          # Better Auth config
  │   ├── db.ts                            # Drizzle/Turso helpers
  │   ├── json.ts                          # JSON loader + Zod validation
  │   ├── evaluate.ts                      # AI evaluation, provider dispatch
  │   ├── guest.ts                         # Guest session localStorage logic
  │   ├── packs.ts                         # Pack access checks
  │   └── stripe.ts                        # Stripe MP client
  ├── scenarios/
  │   ├── 001-production-regression.json
  │   └── 002-flawed-pr.json
  ├── drizzle/
  │   └── schema.ts                        # Drizzle table definitions
   ├── tests/
   │   ├── scenario-validation.test.ts      # Vitest: schema checks
   │   └── e2e/                             # Playwright: user flows
   ├── scripts/
   │   ├── validate-scenarios.ts            # Build-time Zod validation
   │   └── seed.ts                          # DB seed (courses, challenges, packs)
  └── public/
      └── og-image.png                     # Open Graph image for social sharing
```

Root-level:
- `preview-scenario.html` - Scenario authoring tool
- `.wrangler.jsonc` - Workers config (nodejs_compat, compatibility_date, bindings)
- `.github/workflows/ci.yml` - CI pipeline
- `.env.local.example` - Env var definitions

### Hydration strategy

| Page | Hydration | Notes |
|---|---|---|
| Landing (`/`) | None (static) | Pure marketing. Zero JS. |
| Courses (`/courses`) | Server Components | Static listing. Progress bars hydrate on auth check. |
| Challenge (`/challenge/[slug]`) | Client component | ChallengeRunner is a client component with internal state. |
| Dashboard (`/dashboard`) | Server Components | Server-rendered from session cookie. |
| Login (`/login`) | Server Components | Simple form, redirect on success. |

---

## 21. Worker API Structure

```
src/app/                          # Next.js App Router
  ├── api/auth/                   # Auth Server Actions
  ├── api/challenge/              # Challenge Server Actions
  ├── api/sync/                   # Guest-to-auth sync
  ├── api/webhook/                # Stripe Managed Payments webhook handler
  └── ...                         # Other pages

workers/                          # Cloudflare Worker (AI only)
  ├── index.ts                    # Entry point
  ├── evaluate.ts                 # AI evaluation handler
  └── lib/
      ├── deepinfra.ts            # DeepInfra API client
      ├── openrouter.ts           # OpenRouter API client (testing)
      ├── local.ts                # Local model server client
      └── parse.ts                # JSON response parser
```

---

## 22. Deployment Pipeline

### Push to Main (Cloudflare Auto-Deploy)

```
git push main
  ↓
Cloudflare Pages auto-deploys
  → Server Components rendered on Cloudflare edge
  → Workers bundled and deployed alongside Pages site
  ↓
Turso ─── Database migrations
  → drizzle-kit push runs in CI after validate + lint + test pass, only on main
```

**Decision: Single CI workflow deploys both Pages and Workers.** The build CI validates scenarios, lints, tests, and builds. After a successful build, `wrangler deploy` runs as part of the same pipeline. This simplifies the developer workflow: one push triggers everything. The solo founder can also deploy manually with one command (`wrangler deploy`) at any time.

**Key env vars in Pages/Workers settings:** `DATABASE_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `AI_PROVIDER`, `DEEPINFRA_API_TOKEN`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SENTRY_DSN`.

**Key env vars in CI settings:** `DATABASE_URL` (for `drizzle-kit push`), `CLOUDFLARE_API_TOKEN` (for `wrangler deploy`).

### Development Workflow

1. Edit code or JSON → commit.
2. `drizzle-kit push` (local schema changes).
3. `next dev` (frontend preview).
4. `wrangler dev` (optional, only needed if testing Worker locally).
5. `git push main` (triggers CI → auto-deploy).

---

## 23. Open Questions

### Q1: Admin panel?
**No admin UI.** JSON files edited locally, committed to git, deployed. Consider a CLI preview tool later (`npx beyondlgtm preview ./scenarios/001.json`) to verify JSON before deploying.

### Q2: 90-day expiration handling?
**Show free challenges only** after expiration. Maintains engagement, creates natural upsell moment. No renewal mechanism in v1.

### Q3: Free challenge for non-authenticated users?
User plays free challenge without account. At the end, prompted to "Create account to save your results" AND "Join the email list for updates." Both optional. If they skip both, session not saved but email still captured if opted in.

### Q4: Stripe Managed Payments product mapping?
One product per pack. Hosted checkout (redirect to Stripe's hosted page). Webhook matches `product_id` to local `pack` record.

### Q5: Mobile UX for evidence panels?
Mobile-first is a hard requirement. All components use Tailwind's small-screen-first utilities. Specific patterns:
- **Evidence panels**: Metrics as card grid (2-col on mobile, 4-col on desktop). Logs as chat bubbles (left-aligned for system, right-aligned for user).
- **Challenge runner**: Single-column vertical flow. No horizontal scrolling. Touch targets >= 44px.
- **Dashboard**: Stacked cards on mobile, grid on md+. Progress bars always visible.
- **Pack cards**: Vertical stack on mobile, grid on md+. Price always visible.
- **Checkout**: Stripe hosted page handles all form UX (PCI-compliant, mobile-optimized).
- No tables anywhere. Everything is card, flex, or grid. This is a design decision, not architecture, but it constrains component selection: shadcn/ui components all support responsive variants via Tailwind utilities.

### Q6: Localization (i18n)?
**Decision: No localization at launch.** English-only for the entire MVP. Three reasons:

1. **Content bottleneck is real** - 22-25h per scenario. Translating multiplies authoring time. Scenarios are language-dependent (wordplay, cultural context, team dynamics, corporate speak). A German or Spanish version is not a copy-paste.
2. **Solo founder constraint** - 15hrs/week. Every hour spent on i18n infrastructure + translated content is an hour not spent on the core loop (play, evaluate, feedback, buy).
3. **Market signal not there yet** - If nobody is buying in English, translating will not fix product-market fit. If a language segment needs this, you will get the signal from paying users before investing.

**v2+:** Add a `isEnglishOnly` boolean per challenge. Zero upfront cost - no i18n library, no `NEXT_LOCALE` routing, no translation keys in components. When demand arrives, add Next.js i18n routing then.

---

## 24. Security Considerations

| Concern | Mitigation |
|---|---|
| Magic link token theft | HTTP-only cookie, short TTL (15min), single-use. |
| Stripe Managed Payments webhook spoofing | HMAC-SHA256 signature verification on every webhook. |
| DeepInfra API key exposure | Key stored in Workers environment variable. |
| SQL injection in Turso | Parameterized queries via Drizzle ORM. |
| XSS in challenge JSON | Server-rendered. No `dangerouslySetInnerHTML` in React. |
| CSRF | sameSite=Strict cookies. Webhooks use HMAC, not cookies. |
| JSON injection (admin content) | JSON authored by founder, committed to git. No user input. |
| Rate limiting on evaluate endpoint | Cloudflare Rate Limiting rules (100 req/min per IP). |

---

## 25. Risks & Mitigations

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| DeepSeek V4.1 Flash scoring accuracy varies | Medium | High | Temperature 0.3, strict system prompts, rubric-based scoring. Validate with 5-10 test cases. |
| Stripe Managed Payments product category restrictions | Low | Medium | Paddle as backup (similar MoR, established). |
| JSON content authoring bottleneck | High | High | Content is the binding constraint (22-25h per scenario). JSON format must be intuitive. |
| AI evaluation timeout | Low | Medium | 30s Workers paid plan timeout. Fallback scoring. |
| Turso performance at scale | Low | Medium | Fine for MVP. Migration to PostgreSQL possible later. |
| Magic link email delivery delays | Low | Low | Resend is reliable. Add "Link expired, request new one" flow. |

---

## 26. Monthly Cost Summary

| Service | Cost | Notes |
|---|---|---|
| Cloudflare Pages (frontend) | $0 | Free tier covers MVP, no scale billing |
| Cloudflare Workers (AI only) | $5 | Paid plan for 30s timeout |
| Turso (database) | $0 (free tier) → $29 (Developer) | 10GB free, 10M reads/mo |
| DeepInfra (DeepSeek V4.1 Flash) | ~$0.20-60 | Scales with sessions |
| Resend (email) | $0 | Free tier |
| Stripe Managed Payments (payments) | 5% + 50¢/tx | Paid only on revenue |
| Cloudflare Analytics | $0 | Free |
| Custom domain | ~$0.08/mo | Cloudflare Registrar (~$10/year) |
| **Total fixed cost** | **~$5/mo (MVP)** | Workers + domain |
| **Total fixed cost (scaled)** | **~$34/mo (Growth)** | Workers + Turso Developer + domain |
| **Total variable cost** | **+ Stripe Managed Payments fees** | Scales with revenue |

**Cost at growth stages:**

| Stage | DAU | Monthly cost |
|---|---|---|
| MVP | 100 | ~$5/mo |
| Validation | 1,000 | ~$9/mo |
| Growth | 10,000 | ~$34/mo (Workers + Turso Developer) |
| Scale | 100,000 | ~$64/mo (Workers + Turso Scale) |

Even at 100k DAU, total cost is well under EUR 300/mo.

---

## 27. Superseded by Master Plan

The implementation timeline in this document has been replaced by **docs/P0/002-Master-Plan.md**, which reconciles the 9-week compressed timeline from P0 Brainstorm with the detail level of this architecture reference. The Master Plan provides the authoritative 10-week plan with phase gates, environment variables, risk register, and decision log.

This Architecture document remains the source of truth for:
- Data model (8 tables, Drizzle schema)
- Challenge JSON format + Zod validation
- AI provider adapter pattern
- Testing strategy (Vitest + Playwright)
- Guest session schema
- Security considerations
