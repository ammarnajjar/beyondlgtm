---
title: "BeyondLGTM - P0 Master Plan"
updated: 2026-12-04
status: draft
sources: [001-P0-Brainstorm.md, Architecture-20261203.md, AGENTS.md]
---
# BeyondLGTM - P0 Master Plan

> Reconciled implementation plan. Merges P0 Brainstorm's compressed timeline
> with Architecture section 27's detail. 9 weeks dev + ~50h authoring = ~150h
> total. Under the 166h dev budget.

---

## 1. Scope

P0 = the minimal working product that validates demand.

**Definition of done:**
- Visitor lands, plays 1 free challenge, experiences the full loop
- User creates account, returns, plays paid challenges
- User buys a pack via Stripe, gains access
- User sees progress tracked, feels the Duolingo compulsion
- Founder can author a new scenario by writing JSON and pushing to git

---

## 2. Timeline

### Week 1-2: Foundation

**Goal:** App skeleton, DB connected, authoring tool ready, scenario #1 in progress.

**Tasks:**

1. `bun create next-app` with Tailwind + TypeScript + Turbopack
- [AD-HOC] Install precommit formatting hook (lint-staged + simple-git-hooks + Biome)
2. Install shadcn/ui, configure theme (mobile-first dark/light)
3. Set up Turso, create `.env.local` with connection string
4. Define Drizzle schema (all 8 tables), run `drizzle-kit push`
5. Install Better Auth, configure magic link provider with Resend
6. Create `/login` page (email form + magic link submission)
7. Create `/dashboard` shell (auth-gated, nav + placeholder)
8. Create `/courses` page (static, no progress yet)
9. Create `/` landing page (hero, CTA, pricing preview)
10. Create `/pricing` page (pack cards, buy buttons)
11. Create `/about` page (static, about the product)
12. Set up CI pipeline (`.github/workflows/ci.yml`) - validate-scenarios, lint, test, build; `drizzle-kit push` on main push only
13. Create `scenarios/` directory
14. Create `preview-scenario.html` - static preview, reads JSON, renders UI
15. Author Scenario #1 JSON (iterate in preview HTML as you go; parallel with tasks 12-15)
16. Create `scripts/validate-scenarios.ts` + Zod schema for build-time validation
17. Create `scripts/seed.ts` - seed courses, challenges, packs tables
18. Create `wrangler.jsonc` - Workers config (nodejs_compat, compatibility_date, bindings)
19. Install TanStack Query (`@tanstack/react-query`)
20. Install `@sentry/nextjs`, configure DSN, verify test error appears in dashboard

**Deliverable:** App runs locally, auth works, CI validates scenarios on push,
scenario #1 authoring in progress with visual feedback via preview HTML,
seed script ready, TanStack Query installed, Sentry capturing errors from day one.

**Phase gate:** `bunx next build` succeeds. Better Auth login flow works end-to-end.
CI passes on a broken scenario JSON.

### Week 3: Challenge Runner

**Goal:** Interactive challenge flow works with fake AI responses.
This is the core loop. Polish until it's fun with mock data before wiring in AI.

**Tasks:**

1. Create `ChallengeRunner` client component (progress bar, step indicator, navigation; uses TanStack Query for session state)
2. Build `EvidencePanel` - metric cards (2-col mobile grid), log chat bubbles
3. Build `ChoiceSelector` - multiple choice buttons, selected state, next/submit button
4. Build `AnalysisEditor` - free-text textarea, character counter, submit button
5. Build `FeedbackDisplay` - score bar, feedback text, "Next step" button
6. Create `src/lib/json.ts` - `fs.readFile` with `cache: 'force-cache'` for scenario loading, `revalidatePath()` for cache invalidation
7. Wire up challenge loading from JSON files (server-side, cached)
8. Implement step progression logic (step 1 → 2 → 3, with layer labels)
9. Use TanStack Query for ChallengeRunner session state (loading, data, error, refetch)
10. Add loading states, error states, retry logic
11. Mobile layout polish (touch targets >= 44px, single-column flow)
12. Create `/challenge/[slug]/page.tsx` route with `challenge/[slug]/layout.tsx` wrapper (immersive, no nav)
13. Create `(auth)/` route group with shared `layout.tsx` (header nav, footer)

**Deliverable:** User can play through Scenario #1 end-to-end with mock AI responses.

**Phase gate:** All 3 steps play through with mock scoring. Touch targets pass 44px check.
No horizontal scroll on 375px viewport.

### Week 4: AI Integration

**Goal:** Real AI evaluation, working across all 3 environments.

**Tasks:**

1. Create Cloudflare Worker project (`wrangler init`), add to Pages project
2. Implement DeepInfra API client in `workers/lib/deepinfra.ts`
3. Implement OpenRouter API client in `workers/lib/openrouter.ts`
4. Implement Local provider in `workers/lib/local.ts`
5. Create provider adapter (env var dispatch: `AI_PROVIDER`)
6. Implement prompt construction from challenge JSON + user answer
7. Add JSON parsing + validation of AI response
8. Implement fallback behavior (return `expected_score` if AI fails)
9. Test with real scenario data across all 3 providers
10. Configure `.env.local`, `.env.test`, `.env.production` files

**Deliverable:** AI evaluates real answers, consistent scoring across environments,
fallback works when provider is unavailable.

**Phase gate:** All 3 providers score Scenario #1 correctly. Local provider
(`AI_PROVIDER=local`) works in dev. Fallback returns expected_score on timeout.

### Week 5: Session Persistence

**Goal:** Progress saved to database, survives browser refresh.
Guest-to-auth merge is the hard part. Budget extra time for edge cases.

**Tasks:**

1. Define guest session shape in localStorage: `{ session_id, current_challenge_slug, current_step, answers[], created_at }`
2. Create session creation endpoint (Server Action in `src/lib/sync.ts`)
3. Create step response save endpoint (Server Action in `src/lib/sync.ts`)
4. Create session retrieval endpoint (Server Action in `src/lib/sync.ts`)
5. Implement guest session storage (localStorage with above shape)
6. Implement guest-to-auth sync on sign-up (Server Action: merge localStorage into Turso)
7. Implement anonymous session linking (guest creates account → links session)
8. Use TanStack Query for session state in ChallengeRunner and Dashboard
9. Persist across page refresh, browser close, device switch
10. Handle edge cases: multiple sessions, abandoned sessions, stale localStorage

**Deliverable:** Guest plays → signs up → progress is saved and visible on dashboard.

**Phase gate:** Guest starts on mobile browser, closes tab, reopens → progress restored.
Guest signs up → old progress transfers to user account.

### Week 6: Progression + Dashboard

**Goal:** Course structure, unlock mechanics, dashboard shows real progress.

**Tasks:**

1. Implement course loading from database
2. Build level unlock logic (complete step N → unlock step N+1)
3. Update ChallengeRunner to check access (pack owned + unlocked)
4. Build dashboard progress display (progress bar, level grid)
5. Add locked challenge states (padlock icon, "Buy pack to unlock")
6. Implement 90-day pack access check (`expires_at > NOW()`)
7. Add "No pack" state to dashboard with buy CTA

**Deliverable:** Course/level progression works, dashboard reflects real progress,
paywall gates paid content.

**Phase gate:** Free challenge always accessible. Paid challenge locked until
user_packs row exists with `expires_at > NOW()`. Dashboard shows correct scores.

### Week 7: Payments

**Goal:** Stripe integration, users can buy packs and gain access.

**Tasks:**

1. Create packs table, seed €29 and €49 packs in DB (seed script runs on `next build`)
2. Create Stripe Managed Payments products in Stripe dashboard
3. Build `/pricing` page with pack cards and buy buttons (already done in W1-2,
   now wire to real Stripe checkout)
4. Generate Stripe hosted checkout URL (Server Action, requires auth, redirect to `/login` if not authenticated)
5. Implement webhook handler at `app/api/webhook/route.ts` (POST only)
6. Add HMAC-SHA256 signature verification
7. On `payment.succeeded`: create user_pack, set `expires_at = NOW() + 90 days`
8. Handle edge cases: duplicate payments (check `user_packs` for active pack), expired links, user not found
9. Test webhook locally: `stripe login` → `stripe listen --forward-to localhost:3000/api/webhook` → copy signing secret to `.env.local` → `stripe trigger payment_intent.succeeded`
10. Update dashboard to show active pack status and expiry

**Deliverable:** End-to-end purchase flow works. User pays, gets access,
dashboard reflects it.

**Phase gate:** Test checkout with Stripe test mode. Webhook processes `payment.succeeded`.
Dashboard shows pack access after purchase. Duplicate payments handled via active pack check.

### Week 8: Scenario #2 + Polish

**Goal:** Second scenario authored, all UI polished, edge cases handled.

**Tasks:**

1. Author Scenario #2 JSON (22-25h, iterate in preview HTML)
2. Validate Scenario #2 with Zod + AI evaluation tests
3. Polish mobile layouts across all pages
4. Add loading skeletons, empty states, error boundaries
5. Add 404 page
6. Accessibility pass (ARIA labels, keyboard navigation, focus management)
7. Performance audit (Lighthouse, fix any issues)
8. Test all flows: guest play, sign-up, purchase, progress, paywall
9. Deploy to staging, test with real users (friends/colleagues)

**Deliverable:** Two scenarios, polished UI, all flows tested.

**Phase gate:** Lighthouse score >= 80 on mobile. Both scenarios play through
end-to-end. No console errors in production build.

### Week 9: Launch Prep

**Goal:** Production deployment, analytics, documentation.

**Tasks:**

1. Set up production environment variables (Pages + Workers)
2. Connect custom domain (beyondlgtm.com) via Cloudflare Registrar
3. Enable Cloudflare Analytics
4. Verify Workers auto-deploy via Pages on main push
5. Run full end-to-end test on production staging
6. Write launch checklist (domain, env vars, webhook, email delivery)
7. Prepare launch content (HN post, Reddit post, Dev.to post)
8. Soft launch (friends/colleagues), collect feedback
9. Final fixes, then go live

**Deliverable:** Product is live, accessible at beyondlgtm.com, analytics flowing.

**Phase gate:** Landing page loads, free challenge plays, signup works,
Stripe webhook fires in production, emails send via Resend.

---

## 3. Environment Variables

| Variable | Local | Testing | Production |
|---|---|---|---|
| `DATABASE_URL` | `file:./dev.db` | `libsql://...` | `libsql://...` |
| `BETTER_AUTH_SECRET` | any string | any string | random 32+ chars |
| `RESEND_API_KEY` | empty | test key | production key |
| `AI_PROVIDER` | `local` | `openrouter` | `deepinfra` |
| `LOCAL_LLM_URL` | `http://localhost:8000/v1` | - | - |
| `DEEPINFRA_API_TOKEN` | - | - | real token |
| `OPENROUTER_API_KEY` | - | real key | - |
| `DEV_STUB_PACKS` | `true` | `false` | `false` |
| `DEV_DISABLE_EMAIL` | `true` | - | - |
| `STRIPE_SECRET_KEY` | test key | test key | production key |
| `STRIPE_WEBHOOK_SECRET` | local test | local test | production |
| `SENTRY_DSN` | - | - | real DSN |

### CI Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Turso connection string for `drizzle-kit push` |
| `CLOUDFLARE_API_TOKEN` | Auth for `wrangler deploy` |

### Schema Change Policy

All database changes are **additive-only**: add table, add nullable column, add index. Never drop, never change types, never rename columns. Old code versions always work with new schema. No migration files, no rollback risk at launch. See Architecture-20261203.md Section 5 for full policy.

**Key decisions:**
- `DEV_STUB_PACKS=true` disables pack access checks locally. All challenges playable.
- `DEV_DISABLE_EMAIL=true` logs magic link URLs to terminal instead of sending.
- Local LLM runs on `localhost:8000` via any OpenAI-compatible server (ollama, vllm, etc.)

---

## 4. Phase Gates Summary

| Phase | Gate | How to Verify |
|---|---|---|
| W1-2 (Foundation) | Build + auth + CI | `bunx next build` succeeds, login flow works, CI rejects broken JSON |
| W3 (Runner) | Playable challenge | All 3 steps play with mock scoring, 375px viewport, no horizontal scroll |
| W4 (AI) | 3 providers + fallback | Local/test/prod all score correctly, timeout returns expected_score |
| W5 (Persistence) | Guest → auth sync | Mobile guest session survives refresh, transfers on signup |
| W6 (Progression) | Paywall works | Free challenge always open, paid locked without pack, dashboard shows progress |
| W7 (Payments) | Checkout → access | Test purchase grants access, duplicate webhooks ignored |
| W8 (Scenario #2 + polish) | Lighthouse >= 80, 2 scenarios | Both scenarios play through, no console errors |
| W9 (Launch) | Production smoke test | Landing loads, free challenge works, signup + webhook + email in prod |

---

## 5. Risks

| Risk | Probability | Mitigation |
|---|---|---|
| Better Auth + Cloudflare Pages compatibility issues | Medium | Test auth flow in Week 1. If broken, fallback to custom magic link with http-only cookie |
| Local LLM server doesn't produce consistent scoring | Medium | Prompt engineering in W4. Temperature 0.3 + tight rubric. Fallback to expected_score always works |
| Guest-to-auth merge is harder than expected | Medium | Start with localStorage → Turso insert. Keep session_id as the sync key. Don't overcomplicate |
| Stripe MP webhook testing is tricky | Low | `stripe listen --forward-to` handles local testing. Idempotency guard prevents duplicate packs |
| Scenario authoring takes longer than 22-25h | Medium | Preview HTML reduces iteration time. Author scenario content first, then format as JSON |
| 15hrs/week means context-switching overhead | High | Keep sessions small and focused. Document decisions as you go. Don't leave half-done phases |

---

## 6. File Structure (Target)

```
beyondlgtm/
  src/
    ├── app/
    │   ├── page.tsx                     # Landing (static, zero JS)
    │   ├── not-found.tsx                # 404 (App Router convention)
    │   ├── courses/page.tsx             # Course catalog
    │   ├── challenge/[slug]/page.tsx    # Challenge runner
    │   ├── dashboard/page.tsx           # Progress (auth required)
    │   ├── pricing/page.tsx             # Pack listing
    │   ├── login/page.tsx               # Magic link form
    │   ├── about/page.tsx               # About page
    │   └── api/
    │       ├── auth/[...all]            # Better Auth catch-all
    │       ├── challenge/
    │       │   ├── route.ts             # Session CRUD (GET/POST)
    │       │   └── submit/
    │       │       └── route.ts         # Submit answer (POST)
    │       ├── sync/route.ts            # Guest-to-auth sync (POST)
    │       └── webhook/route.ts         # Stripe MP webhook (POST)
    ├── components/
    │   ├── ui/                          # shadcn/ui primitives
    │   ├── ChallengeRunner.tsx          # Client component, TanStack Query
    │   ├── EvidencePanel.tsx            # Metrics cards, log bubbles
    │   ├── ChoiceSelector.tsx           # Multiple choice, selected state
    │   ├── AnalysisEditor.tsx           # Free-text, character counter
    │   ├── FeedbackDisplay.tsx          # Score bar, feedback, next step
    │   ├── CourseGrid.tsx               # Course cards
    │   ├── PackCard.tsx                 # Pack listing cards
    │   ├── MagicLinkForm.tsx            # Email input + submit
    │   ├── DashboardProgress.tsx        # Progress bar, level grid
    │   └── PaywallModal.tsx             # Buy CTA, locked challenges
    ├── (auth)/
    │   └── layout.tsx                   # Shared auth layout — Navbar + main wrapper
    └── challenge/
        └── [slug]/
            └── layout.tsx               # Challenge layout — immersive, no nav (W3#13)
    ├── lib/
    │   ├── auth.ts                      # Better Auth config
    │   ├── db.ts                        # Drizzle/Turso helpers
    │   ├── json.ts                      # Scenario JSON loader + cache
    │   ├── evaluate.ts                  # AI provider dispatch
    │   ├── guest.ts                     # Guest session localStorage
    │   ├── packs.ts                     # Pack access checks
    │   ├── stripe.ts                    # Stripe MP client
    │   └── sync.ts                      # Guest-to-auth Server Action
    ├── scenarios/                       # Scenario JSON files
    │   ├── 001-production-regression.json
    │   └── 002-flawed-pr.json
    ├── drizzle/
    │   └── schema.ts                    # All 8 tables
    ├── tests/
    │   ├── scenario-validation.test.ts  # Vitest: JSON schema
    │   └── e2e/                         # Playwright: user flows
    ├── scripts/
    │   ├── validate-scenarios.ts        # Build-time Zod validation
    │   └── seed.ts                      # DB seed (courses, challenges, packs)
  ├── workers/
    │   ├── index.ts                     # Worker entry
    │   ├── evaluate.ts                  # AI evaluation handler
    │   └── lib/
    │       ├── deepinfra.ts
    │       ├── openrouter.ts
    │       ├── local.ts
    │       └── parse.ts
  ├── public/
    │   └── og-image.png                 # Static OG image
  ├── preview-scenario.html              # Scenario authoring tool
  ├── .wrangler.jsonc                    # Workers config
  ├── .github/workflows/ci.yml           # CI pipeline
  └── .env.local.example                 # Env var definitions
```

---

## 7. Effort Breakdown

| Phase | Weeks | Hours | Notes |
|---|---|---|---|
| Foundation | 2 | 30 | Scaffold, auth, pages, CI, preview HTML |
| Scenario #1 authoring | 2 | 22-25 | Parallel with foundation |
| Challenge Runner | 1 | 18 | 7 components, mobile polish |
| AI Integration | 1 | 14 | Workers setup, 3 providers, prompt construction |
| Session Persistence | 1 | 14 | Guest-to-auth merge is the hard part |
| Progression + Dashboard | 1 | 10 | Course unlocks, paywall gate |
| Payments | 1 | 12 | Stripe MP, webhook, edge cases |
| Scenario #2 + Polish | 1 | 22-25 | Authoring + UI polish + audit |
| Launch Prep | 1 | 5 | Deployment, domain, analytics, launch content |
| **Total** | **9** | **147-153h** | Under 166h budget (166h dev + ~50h authoring) |

---

## 8. Sources & Tradeoffs

From **P0 Brainstorm**:
- Compressed auth timeline (1 week vs 2) -- Better Auth is genuinely fast
- Challenge Runner as Week 3 (not Week 5) -- core loop first
- Scenario #2 in Week 8 (not Week 12) -- parallel polish path

From **Architecture Sec 27**:
- Guest sessions and dashboard shell included in foundation
- Workers setup + configuration included in AI week
- Idempotency via user_packs active-check (no webhook_events table)
- 3-environment AI strategy (local/openrouter/deepinfra)
- 90-day pack access window enforcement

From **AGENTS.md**:
- Mobile-first requirement enforced at every phase gate
- JSON content model (author on disk, git-committed, no admin UI)
- One-time passes, no subscriptions
- 15hrs/week context-switching awareness

---

## 9. Decision Log

| # | Decision | Value | Rationale |
|---|---|---|---|
| 1 | Timeline | 10 weeks, not 14.5 | P0 compressed auth (1 week vs 2) + Workers merged into AI week. Architecture's 14.5 weeks overestimated auth setup and Cloudflare Pages config. |
| 2 | Challenge Runner before AI | W3 runner, W4 AI | The runner is the only reason someone plays. Polish UI with mock responses first. |
| 3 | Guest-to-auth sync key | localStorage session_id | Simplest key that works across devices (user generates session, shares it, or we store it in auth cookie on signup). |
| 4 | Preview HTML | Standalone single-file HTML | Zero dependencies, reads JSON directly, instant visual feedback. Authoring iteration tool. |
| 5 | Build-time scenario validation | Zod validation in `next build` | Fail before deploy, not in user's face. CI blocks bad scenarios. |
| 6 | Local LLM on port 8000 | OpenAI-compatible server | Any compatible server works (ollama, vllm). Standard port, standard API format. |
| 7 | Static OG image at launch | One PNG file | Zero dependencies, zero runtime cost. Dynamic OG images in v2+. |
| 8 | Phase gates per week | Required before next phase | Solo founder. Debugging two broken phases simultaneously wastes 2x the time. |
| 9 | One-time passes only | EUR 29 / EUR 49 | Engineers resist recurring commitments. Simpler to price, explain, and operate. |
| 10 | No i18n at launch | English only | Solo founder. Focus on one language, one market, validate demand first. |
| 11 | Cloudflare auto-deploy | Push to main triggers auto-deploy | Pages + Workers bundled. CI does validation + `drizzle-kit push` on main only. One-click rollback in Cloudflare dashboard. |
| 12 | Schema change policy | Additive-only | Never drop, never change types. Old code always works with new schema. No migration files, no rollback risk at launch. |
| 13 | TanStack Query for React state | Yes | Replaces manual fetch + useState. Automatic caching, refetch on focus, invalidation after sync. +11KB gzipped bundle. |
| 14 | Guest session shape | `{ session_id, current_challenge_slug, current_step, answers[], created_at }` | Minimum viable. Expand later with timestamp, score, completed_at. |
| 15 | Payment auth gate | Login required before checkout | Eliminates lookup-by-email problem. `client_reference_id: user.id` → webhook creates `user_pack`. |
| 16 | Webhook idempotency | `user_packs` active-check | No `webhook_events` table. Check for existing active pack on duplicate payments. |
| 17 | Webhook handler path | `app/api/webhook/route.ts` | One payment provider. Simple standard path. No `/stripe-mp` suffix. |
| 18 | Seed script | Separate file + build chain | `package.json` `"build": "next build && bun scripts/seed.ts"`. Flexible, runs on CI and local. |
| 19 | Local database | `file:./dev.db` | SQLite-compatible, no external server needed. Drizzle `push` works with file:// |
