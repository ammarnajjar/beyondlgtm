---
title: "BeyondLGTM - P0 Implementation Brainstorm"
updated: 2026-12-04
status: superseded
sources: [P0 table itemization, Architecture-20261203.md]
---

> **⚠️ SUPERSEDED** by [002-Master-Plan.md](./002-Master-Plan.md). Kept for historical reference only.

# BeyondLGTM - P0 Implementation Brainstorm

> Brainstorm document for MVP P0 scope, implementation plan, and open questions.
> Not a final spec. A working proposal to review and refine.

---

## 1. What Is P0

P0 = the minimal working product that validates demand. Not a polished platform. Not a feature-complete system. The thing where a stranger can sign up, play challenges, buy a pack, and feel the core value proposition.

**Definition of done:**

- Visitor lands, plays 1 free challenge, experiences the full loop
- User creates account, returns, plays paid challenges
- User buys a pack via Stripe, gains access
- User sees progress tracked, feels the Duolingo compulsion
- Founder can author a new scenario by writing JSON and pushing to git

---

## 2. What's Already Decided

These items come from existing docs and require no further decision:


| Decision               | Value                                                                                                                  | Source                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Tech stack             | Next.js 16, Cloudflare Pages + Workers, Turso, Drizzle, Better Auth, Stripe MP, DeepSeek V4.1 Flash, Resend, shadcn/ui | Architecture-20261203.md |
| Content model          | JSON-defined challenges, Zod validation, no admin UI                                                                   | Architecture-20261203.md |
| Auth                   | Email magic links, guest sessions via localStorage                                                                     | Architecture-20261203.md |
| Pricing                | €29 single pack, €49 full pack, 90-day access                                                                          | Architecture-20261203.md |
| AI strategy            | 3 environments (local, openrouter, deepinfra), adapter pattern                                                         | Architecture-20261203.md |
| Mobile-first           | Hard requirement, cards over tables, chat-bubble logs                                                                  | Architecture-20261203.md |
| Content at launch      | 2 scenarios (incident response + code review)                                                                          | P0 table itemization   |
| Guest experience       | Free challenge before sign-up, not required for first play                                                             | Architecture-20261203.md |
| Fallback               | Return expected\_score from JSON if AI fails                                                                           | Architecture-20261203.md |
| Content authoring time | 22-25h per scenario | P0 decision |
| Dev effort             | 166 hours                                                                                                            | P0 table itemization   |
| Total P0 effort        | 216 hours (166 dev + 50 content) | P0 table itemization |
| Timeline               | 9 weeks (parallel authoring = 9 weeks) | P0 table itemization |


---

## 3. Open Questions

These need answers before implementation starts. I'm listing my best guess assumptions and flagging what needs your input.

### Q1: Course Structure at Launch

**Assumption:** 1 course ("Fundamentals") containing both scenarios as levels 1 and 2.

**Alternative:** 2 separate courses, each with 1 scenario.

**Implications:**

- 1 course = simpler data model, unified progress bar, one paywall gate
- 2 courses = more granular pack structure (buy "Incident Response" without "Code Review"), but more UI complexity

**Decision needed:** How many courses at launch? Which names?

**Answer:** 1 course, "Fundamentals" is a good name.

---

### Q2: Free Challenge Scope

**Assumption:** Exactly 1 free challenge (Scenario #1, "Production Regression") available to non-authenticated visitors. This challenge has 2-3 steps.

**Alternative:** 1 free challenge per course, or unlimited free challenges with watermarked feedback.

**Implications:**

- 1 free challenge = simple, clear paywall moment, proven conversion pattern (Prepd, Cla64)
- Multiple free challenges = more generous, harder paywall moment, potentially better acquisition

**Decision needed:** How many free challenges? Which scenario?

**Answer:** Exactly 1 free challenge (Scenario #1, "Production Regression")

---

### Q3: Free-to-Paid Conversion Flow

**Assumption:** After completing the free challenge, show a full-screen modal: "Want more? Buy the incident response pack for €29. Or create an account to save your results." Two CTAs: "Buy now" and "Create account, maybe later."

**Implications:**

- Direct buy CTA = higher conversion if they're already engaged, but friction
- Account-first = lower immediate conversion, better long-term tracking, email capture

**Decision needed:** What's the primary CTA after free challenge? Buy or sign-up?

**Answer:** Buy or sign-up (two CTAs after free challenge: "Buy pack" and "Create account")

---

### Q4: Pack Contents

**Assumption:**

- €29 pack = 1 scenario (all levels within it). "Incident Response Pack" or "Code Review Pack"
- €49 pack = both scenarios at launch

**Implications:**

- One course per pack = cleaner unit, easier price comparison
- Multiple courses per pack = more value perception, harder to price at €49

**Decision needed:** What exact content goes in each pack?

**Answer:** €29 = 1 scenario. €49 = both scenarios (1 course with 2 levels).

---

### Q5: Landing Page

**Assumption:** Single-page marketing site: hero section, what it is (engineering judgment practice), free challenge CTA, pricing preview, social proof placeholder, footer with links.

**Pages:**

- `/` - Landing (static, zero JS)
- `/courses` - Course catalog (static listing at launch, no progress yet)
- `/pricing` - Pack listing with buy buttons
- `/challenge/[slug]` - Free challenge for non-authenticated users
- `/login` - Magic link form
- `/dashboard` - Auth required, shows progress, available challenges, purchase status

**Decision needed:** Is this the right page set? Any pages I'm missing or shouldn't build?

**Answer:** Missing pages: /about

---

### Q6: Guest Session Data

**Assumption:** Guest progress stored in localStorage. On sign-up, sync localStorage data to Turso via Server Action. On guest sign-in (no account exists), create account and sync. On guest returning (already has account), auto-link session.

**What persists for guests:** Current challenge, current step, choices made, analysis text. NOT persistent across browser/device.

**Decision needed:** What guest data should persist in localStorage? Steps completed? Scores? Or just current challenge state?

**Answer:** Current challenge + step number, choices made per step, session ID. Start simple.

---

### Q7: Email Capture

**Assumption:** After free challenge completion, two opt-in checkboxes: "Create account" (required for progress save) and "Join email list for new challenges" (optional, goes to email_list table).

**Decision needed:** Opt-in or default-with-opt-out for email list? This affects compliance (GDPR) and list quality.

**Answer:** Opt-in

---

### Q8: Dashboard at Launch

**Assumption:** Dashboard shows:

- Current progress (progress bar + level grid for enrolled courses)
- Available challenges (locked/unlocked)
- Purchase status (pack access expiry date)
- "Buy pack" CTA if no active pack

**Not in P0:** Streak tracking, XP system, tier display, social features, email digests.

**Decision needed:** What belongs in the dashboard? What can wait for v2?

**Answer:** What belongs in the dashboard:

- Current progress (progress bar + level grid for enrolled courses)
- Available challenges (current → unlocked, next one → locked)

---

### Q9: Scenario Titles and Names

**Assumption:**

- Scenario #1: "The Production Regression" (incident response, 3 steps)
- Scenario #2: "The Flawed PR" (code review, 2-3 steps)
- Course: "Fundamentals"

**Decision needed:** Confirm these titles, or provide alternatives. Any preference on scenario naming conventions?

**Answer:** Assumptions confirmed.

---

### Q10: Deployment Workflow

**Assumption:**

- Cloudflare Pages auto-deploys on push to main (Pages + Workers bundled)
- CI runs validate + lint + test, then `drizzle-kit push` on main push only
- Turso migrations via `drizzle-kit push` (no migration files, additive-only changes)
- Cloudflare dashboard has one-click rollback button (reverts to previous deploy)

**Decision needed:** Should Workers deployment be automated in Pages build step, or separate `wrangler deploy` in CI? The Architecture doc mentions both options.

**Answer:** Pushing to main triggers Cloudflare auto-deploy. CI does validation + `drizzle-kit push` on main. No separate deployment command needed. CI env vars: `DATABASE_URL`, `CLOUDFLARE_API_TOKEN`. Pages/Workers env vars: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `AI_PROVIDER`, `DEEPINFRA_API_TOKEN`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SENTRY_DSN`.

**Schema change policy:** All database changes are additive (add table, add nullable column, add index). Never drop, never change types. This means old code versions always work with new schema. No migration files, no rollback risk at launch. See Architecture-20261203.md Section 5 for full policy.

---

### Q11: Analytics at Launch

**Assumption:** Cloudflare Analytics (free, edge-native). Track: page views, challenge completions, free-to-paid conversion rate. No custom dashboard in P0.

**Decision needed:** Any metrics Cloudflare Analytics can't track that you want custom tracking for?

**Answer:** Not for now, start simple.

---

### Q12: Checkout Flow

**Assumption:** Stripe Managed Payments hosted checkout. User clicks "Buy" → redirected to Stripe's hosted page → completes payment → Stripe sends webhook → user_pack created → redirect back to dashboard.

**Not in P0:** Embedded checkout, saved payment methods, one-click repurchase.

**Decision needed:** Confirmed that hosted checkout redirect is acceptable UX for P0?

**Answer:** Confirmed.

---

### Q13: Scenario Authoring Workflow

**Problem:** Scenario #1 JSON takes 22-25h to author. Without a preview, the loop is: edit JSON → guess how it renders → build runner → swap in JSON → discover layout issues. Long feedback cycle.

**Solution:** A single static `preview-scenario.html` file, zero dependencies, reads JSON from `scenarios/` via fetch. Renders evidence cards, choice buttons, text editor, feedback - roughly 90% of the final runner UI. Just open in browser. Auto-reload on save.

This lets the founder iterate on JSON content and see rendered UI immediately, mid-authoring. The runner components can be built in parallel with placeholder data, then wired to real JSON when ready.

**Recommendation:** Build preview HTML in Week 1 (a few hours). Author Scenario #1 JSON in parallel with codebase setup, validating as you go. When the runner is ready, swap preview for the real thing.

---

### Q14: Localization (i18n)?

**Decision: No localization at launch.** English-only for the entire MVP. Three reasons:

1. **Content bottleneck is real** - 22-25h per scenario. Translating multiplies authoring time. Scenarios are language-dependent (wordplay, cultural context, team dynamics, corporate speak).
2. **Solo founder constraint** - 15hrs/week. Every hour spent on i18n infrastructure + translated content is an hour not spent on the core loop.
3. **Market signal not there yet** - If nobody is buying in English, translating will not fix product-market fit. If a language segment needs this, you will get the signal from paying users before investing.

**v2+:** Add a `isEnglishOnly` boolean per challenge. Zero upfront cost - no i18n library, no `NEXT_LOCALE` routing, no translation keys. When demand arrives, add Next.js i18n routing then.

---

## 4. P0 Scope Proposal

Based on the answers to the above, here's my proposed P0 scope:

### In Scope (P0)


| Feature                 | Description                                                                   | Hours                                |
| ----------------------- | ----------------------------------------------------------------------------- | ------------------------------------ |
| **Project setup**       | Next.js 16, Cloudflare Pages, Tailwind + shadcn/ui, Drizzle, Turso connection | 15                                   |
| **Landing page**        | Static marketing page with free challenge CTA                                 | 8                                    |
| **Course catalog**      | Static listing of available courses                                           | 5                                    |
| **Auth (Better Auth)**  | Magic link email flow, cookie session, guest session detection                | 20                                   |
| **Guest session**       | localStorage persistence, sync-to-server on sign-up                           | 10                                   |
| **Challenge runner**    | Evidence panel, choice selector, analysis editor, feedback display            | 30                                   |
| **Progression system**  | Course/level unlocking, progress bar, completion tracking                     | 15                                   |
| **AI evaluation**       | Cloudflare Worker endpoint, DeepInfra integration, 3-env adapter              | 20                                   |
| **Session persistence** | Save answers to Turso, guest-to-auth sync, session CRUD                       | 10                                   |
| **Dashboard**           | Progress view, available challenges, pack status                              | 10                                   |
| **Stripe integration**  | Managed Payments checkout, webhook handler, 90-day access                     | 20                                   |
| **Pricing page**        | Pack listing with buy buttons                                                 | 5                                    |
| **Login page**          | Magic link form                                                               | 3                                    |
| **Scenario #1**         | Write, validate, test the incident response scenario                          | 25                                   |
| **Scenario #2**         | Write, validate, test the code review scenario                                | 25                                   |
| **Polish + mobile**     | Responsive tweaks, error states, loading states, edge cases                   | 10                                   |
| **Total dev**           |                                                                               | **166**                              |
| **Total content**       |                                                                               | **50**                               |
| **Total**               |                                                                               | **216** (166 dev + 50 content, authoring parallel with dev = 9 weeks) |


### Out of Scope (v2+)


| Feature                       | Reason                                                    |
| ----------------------------- | --------------------------------------------------------- |
| Streak tracking               | Retention mechanic, but not core to validation            |
| XP/tier system (Junior→Staff) | Nice-to-have, not decision-relevant                       |
| Email digest                  | Requires scheduling infrastructure                        |
| Admin dashboard               | JSON on disk is the admin system                          |
| Social sharing                | Distribution comes from content posts, not in-app sharing |
| Subscription billing          | Locked to one-time passes for v1                          |
| Mobile native app             | Platform friction, not needed                             |
| Multi-language                | English-first, i18n in v2 only                                      |
| B2B features                  | B2C validation first                                      |
| Advanced analytics dashboard  | Cloudflare Analytics suffices for P0                      |
| Password auth / 2FA           | Magic links meet the requirement                          |
| Passkey support               | Not a user need at this stage                             |


---

## 5. Implementation Plan (Week-by-Week)

### Week 1-2: Foundation

**Goal:** App skeleton, DB connected, first challenge rendering.

**Tasks:**

1. `bun create next-app` with Tailwind + TypeScript
2. Install shadcn/ui, configure theme (mobile-first dark/light)
3. Create `preview-scenario.html` - static preview, reads JSON, renders UI (a few hours, authoring feedback loop)
4. Set up Turso database, create `.env.local` with connection string
5. Define Drizzle schema, run `drizzle-kit push`
6. Create all 8 tables via Drizzle
7. Set up Cloudflare Pages project, connect to git repo
8. Install Better Auth, configure magic link provider with Resend
9. Create `/login` page with email form + magic link submission
10. Create `/dashboard` shell (auth-gated, shows nav + placeholder)
11. Create `/courses` page (static, no progress yet)
12. Create `/` landing page (hero, CTA, pricing preview)
13. Create `/about` page (static, about the product)
14. Author Scenario #1 JSON (22-25h, iterating in preview HTML as you go)
15. Set up Zod validation for challenge JSON
16. Create `scripts/seed.ts` - seed courses, challenges, packs tables
17. Create `wrangler.jsonc` - Workers config (nodejs_compat, compatibility_date, bindings)
18. Install TanStack Query (`@tanstack/react-query`)

**Deliverable:** App runs locally, can load Scenario #1 JSON, display evidence + choices, no AI evaluation yet.

---

### Week 3: Challenge Runner

**Goal:** Interactive challenge flow works with fake AI responses.

**Tasks:**

1. Create `ChallengeRunner` client component
2. Build `EvidencePanel` - renders metric cards, log chat bubbles
3. Build `ChoiceSelector` - multiple choice buttons, selected state
4. Build `AnalysisEditor` - free-text textarea, character counter
5. Build `FeedbackDisplay` - score bar, feedback text, "Next step" button
6. Wire up challenge loading from JSON files (static import)
7. Implement step progression logic (step 1 → 2 → 3)
8. Add loading states, error states, retry logic
9. Mobile layout polish (touch targets, single-column flow)
10. Install TanStack Query for session state management
11. Create `/challenge/[slug]/page.tsx` route with `challenge/[slug]/layout.tsx` wrapper (immersive, no nav)
12. Create `(auth)/` route group with shared `layout.tsx` (header nav, footer)

**Deliverable:** User can play through Scenario #1 end-to-end with mock AI responses.

---

### Week 4: AI Integration

**Goal:** Real AI evaluation, working across all 3 environments.

**Tasks:**

1. Create Cloudflare Worker project (`wrangler init`), create `.wrangler.jsonc` with bindings
2. Implement DeepInfra API client in `workers/lib/deepinfra.ts`
3. Implement OpenRouter API client in `workers/lib/openrouter.ts`
4. Implement Local provider in `workers/lib/local.ts`
5. Create provider adapter with env var dispatch
6. Implement prompt construction from challenge JSON + user answer
7. Add JSON parsing + validation of AI response
8. Implement fallback behavior (expected_score)
9. Connect Worker to Pages (fetch Worker endpoint from frontend)
10. Test with real scenario data across all 3 providers
11. Set up `.env.local`, `.env.test`, `.env.production` files

**Deliverable:** AI evaluates real answers, consistent scoring across environments, fallback works.

---

### Week 5: Session Persistence

**Goal:** Progress saved to database, survives browser refresh.

**Tasks:**

1. Define guest session shape in localStorage: `{ session_id, current_challenge_slug, current_step, answers[], created_at }`
2. Create session CRUD endpoints (Server Actions in `src/lib/sync.ts`)
3. Implement guest session storage (localStorage with above shape)
4. Implement guest-to-auth sync on sign-up (merge localStorage → Turso)
5. Implement anonymous session linking (guest creates account → links session)
6. Use TanStack Query for session state in ChallengeRunner and Dashboard
7. Persist across page refresh, browser close, device switch

**Deliverable:** Guest plays → signs up → progress is saved and visible on dashboard.

---

### Week 6: Progression + Dashboard

**Goal:** Course structure, unlock mechanics, dashboard shows progress.

**Tasks:**

1. Implement course loading from database
2. Build level unlock logic (complete step N → unlock step N+1)
3. Update ChallengeRunner to check access (pack owned + unlocked)
4. Build dashboard progress display (progress bar, level grid)
5. Add locked challenge states (padlock icon, "Buy pack to unlock")
6. Implement 90-day pack access check (expires_at > NOW())
7. Add "No pack" state to dashboard with buy CTA

**Deliverable:** Course/level progression works, dashboard reflects real progress, paywall gates paid content.

---

### Week 7: Payments

**Goal:** Stripe integration, users can buy packs and gain access.

**Tasks:**

1. Create packs table, seed €29 and €49 packs
2. Create Stripe Managed Payments products in Stripe dashboard
3. Build `/pricing` page with pack cards and buy buttons
4. Generate Stripe hosted checkout URL (Server Action, require auth before checkout)
5. Implement webhook handler at `app/api/webhook/route.ts`
6. Add HMAC-SHA256 signature verification
7. On `payment.succeeded`: create user_pack, set expires_at
8. Handle edge cases: duplicate payments (check user_packs for active pack), expired links, user not found
9. Test webhook locally with `stripe login` → `stripe listen --forward-to localhost:3000/api/webhook` → copy signing secret → `stripe trigger payment_intent.succeeded`
10. Update dashboard to show active pack status and expiry

**Deliverable:** End-to-end purchase flow works. User pays, gets access, dashboard reflects it.

---

### Week 8: Scenario #2 + Polish

**Goal:** Second scenario authored, all UI polished, edge cases handled.

**Tasks:**

1. Author Scenario #2 JSON (22-25h)
2. Validate Scenario #2 with Zod + AI evaluation tests
3. Polish mobile layouts across all pages
4. Add loading skeletons, empty states, error boundaries
5. Add 404 page
6. Accessibility pass (ARIA labels, keyboard navigation)
7. Performance audit (Lighthouse, fix any issues)
8. Test all flows: guest play, sign-up, purchase, progress, paywall
9. Deploy to staging, test with real users (friends/colleagues)

**Deliverable:** Two scenarios, polished UI, all flows tested.

---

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

---

## 6. Risks


| Risk                                 | Impact                                          | Mitigation                                                                                              |
| ------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Scenario quality is poor             | Users play free challenge, leave, no conversion | Test scenario with 5+ target engineers before coding. Iterate content until they engage.                |
| Stripe MP webhook reliability issues | Users pay but don't get access                  | Idempotent webhook handler, manual fallback (create account from Stripe dashboard)                      |
| AI evaluation inconsistent           | Same answer gets different scores               | Temperature 0.3, strict system prompt, validate with test suite. Fallback to expected\_score.           |
| Guest session data loss              | User plays, clears browser, loses progress      | localStorage is fragile. On sign-up, prompt to save. Offer email-based session restore if needed.       |
| Mobile UX is bad                     | Users can't play comfortably                    | Design everything on mobile frames first. Test on real phones, not just browser DevTools.               |
| Content authoring bottleneck         | Can't ship 2 scenarios in time                  | Scenario #1 is the bottleneck. Get it right. Scenario #2 can be added post-launch if needed.            |
| Free-to-paid conversion is low       | Users play free, never buy                      | This is a product-market fit signal. If <1%, the problem may be scenario quality or pricing, not UX. |


---

## 7. File Structure (Final)

```
src/
  ├── app/
  │   ├── not-found.tsx               # 404 (App Router convention)
  │   ├── page.tsx                    # Landing page (static)
  │   ├── courses/page.tsx            # Course catalog
  │   ├── challenge/[slug]/page.tsx   # Challenge runner
  │   ├── dashboard/page.tsx          # Progress (auth required)
  │   ├── pricing/page.tsx            # Pack listing
  │   ├── login/page.tsx              # Magic link form
  │   ├── about/page.tsx              # About page
  │   └── api/
  │       ├── auth/[...all]           # Better Auth catch-all
  │       ├── challenge/
  │       │   ├── route.ts            # Session CRUD (GET/POST)
  │       │   └── submit/
  │       │       └── route.ts        # Submit answer (POST)
  │       ├── sync/route.ts           # Guest-to-auth sync (POST)
  │       └── webhook/route.ts        # Stripe MP webhook (POST)
  ├── components/
  │   ├── ui/                         # shadcn/ui primitives
  │   ├── ChallengeRunner.tsx         # Client component, TanStack Query
  │   ├── EvidencePanel.tsx           # Metrics cards, log bubbles
  │   ├── ChoiceSelector.tsx          # Multiple choice buttons
  │   ├── AnalysisEditor.tsx          # Free-text input
  │   ├── FeedbackDisplay.tsx         # Score + AI feedback
  │   ├── CourseGrid.tsx              # Course listing + progress
  │   ├── PackCard.tsx                # Pack purchase card
  │   ├── MagicLinkForm.tsx           # Email input
  │   ├── DashboardProgress.tsx       # Progress bar + level grid
  │   └── PaywallModal.tsx            # Post-free-challenge CTA
  ├── (auth)/
  │   └── layout.tsx                  # Shared auth layout — Navbar + main wrapper
  └── challenge/
      └── [slug]/
          └── layout.tsx              # Challenge layout — immersive, no nav (W3#13)
  ├── lib/
  │   ├── auth.ts                     # Better Auth config
  │   ├── db.ts                       # Drizzle/Turso helpers
  │   ├── json.ts                     # JSON loader + Zod validation
  │   ├── evaluate.ts                 # AI evaluation, provider dispatch
  │   ├── guest.ts                    # Guest session localStorage logic
  │   ├── sync.ts                     # Guest-to-auth Server Action
  │   ├── packs.ts                    # Pack access checks
  │   └── stripe.ts                   # Stripe MP client
  ├── scenarios/
  │   ├── 001-production-regression.json
  │   └── 002-flawed-pr.json
├── workers/
│   ├── index.ts
│   ├── evaluate.ts
│   └── lib/
│       ├── deepinfra.ts
│       ├── openrouter.ts
│       ├── local.ts
│       └── parse.ts
├── drizzle/
│   └── schema.ts                     # Drizzle table definitions
├── tests/
│   ├── scenario-validation.test.ts   # Vitest: schema checks
│   └── e2e/                          # Playwright: user flows
├── scripts/
│   ├── validate-scenarios.ts         # Build-time Zod validation
│   └── seed.ts                       # DB seed (courses, challenges, packs)
└── public/
    └── og-image.png                  # Open Graph image for social sharing
```

Root-level:
- `preview-scenario.html` - Scenario authoring tool
- `.wrangler.jsonc` - Workers config (nodejs_compat, compatibility_date, bindings)
- `.github/workflows/ci.yml` - CI pipeline
- `.env.local.example` - Env var definitions

---

## 8. Database Schema (P0)

```sql
-- users: email addresses from Better Auth
-- user_sessions: tracks active sessions for progress
-- user_step_responses: individual step answers + AI scores
-- courses: course definitions (1 course at launch)
-- challenges: challenge definitions (linked to courses)
-- packs: available packs (€29 single, €49 full)
-- user_packs: purchased packs with 90-day expiry
-- user_progress: composite progress tracking
-- email_list: opt-in leads
```

Full schema matches Architecture-20261203.md Section 11.

---

## 9. Decision Log


| Decision         | Value                             | Date       | Source                   |
| ---------------- | --------------------------------- | ---------- | ------------------------ |
| Framework        | Next.js 16 + Server Components    | 2026-12-03 | Architecture             |
| Hosting          | Cloudflare Pages + Workers        | 2026-12-03 | Architecture             |
| Database         | Turso (LibSQL)                    | 2026-12-03 | Architecture             |
| ORM              | Drizzle ORM                       | 2026-12-03 | Architecture             |
| Auth             | Better Auth + magic links         | 2026-12-03 | Architecture             |
| Payments         | Stripe Managed Payments           | 2026-12-03 | Architecture             |
| AI Model         | DeepSeek V4.1 Flash via DeepInfra | 2026-12-03 | Architecture             |
| Email            | Resend                            | 2026-12-03 | Architecture             |
| UI               | shadcn/ui + Tailwind CSS          | 2026-12-03 | Architecture             |
| Content          | JSON + Zod                        | 2026-12-03 | Architecture             |
| Scenarios        | 2 at launch                       | 2026-12-01 | Evaluation               |
| Pricing          | €29 / €49 one-time                | 2026-12-03 | Architecture             |
| Access           | 90-day window                     | 2026-12-03 | Architecture             |
| Guest experience | Free challenge before account     | 2026-12-03 | Architecture             |
| Course structure | 1 course ("Fundamentals")          | 2026-12-03 | P0 Q1                    |
| Free challenge   | Scenario #1 (Production Regression) | 2026-12-03 | P0 Q2                    |
| Post-free CTA    | Buy or sign-up                    | 2026-12-03 | P0 Q3                    |
| Pack contents    | €29 = 1 scenario, €49 = both       | 2026-12-03 | P0 Q4                    |
| Email capture    | Opt-in                            | 2026-12-03 | P0 Q7                    |
| Dashboard scope  | Progress + challenge states        | 2026-12-03 | P0 Q8                    |
| Scenario titles  | Production Regression + Flawed PR | 2026-12-03 | P0 Q9                    |
| Deployment       | Push to main triggers Cloudflare auto-deploy; CI validates + runs `drizzle-kit push` on main | 2026-12-04 | P0 Q10 |
| Checkout         | Hosted redirect (Stripe)          | 2026-12-03 | P0 Q12                   |
| Scenario authoring | Local HTML preview for feedback loop | 2026-12-03 | P0 Q13                   |
| Localization     | English-only at launch            | 2026-12-04 | P0 Q14                   |
| Schema changes   | Additive-only: add table, add nullable column, add index. Never drop or change types. | 2026-12-04 | Architecture Sec 5 |


---

## 10. All Questions Answered

All 14 open questions resolved. Decision log above captures every answer. Ready to convert to spec.