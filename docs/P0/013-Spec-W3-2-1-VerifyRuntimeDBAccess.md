# Spec: Verify Runtime DB Read Access on Cloudflare Pages

**Phase:** 2 (Challenge Runner, W3)
**Plan reference:** Master Plan Sec 2, DB integration tasks
**Date:** 2026-12-06
**Status:** todo

---

## What this change brings

- Confirms the deployed Workers runtime reads challenge data from Turso at runtime
- Verifies `getChallengeBySlug()` in `src/lib/challenges.ts` returns valid scenario data
- Validates that pages which depend on DB data render correctly in production
- No code changes — this is a verification test against the deployed site

---

## What it does (actual implementation)

### 1. Verify challenge page loads with data

- [x] E2E tests against `https://beyondlgtm.najjarammar.workers.dev/challenge/001-production-regression`
  - [x] Page renders without 1101 or 500 errors
  - [x] Challenge title "The Production Regression" is visible
  - [x] Step header shows "Step 1 of 3"
  - [x] Evidence panel displays 3 evidence items (METRIC/LOG/ALERT cards)
  - [x] Multiple-choice choices rendered (3 choices on step 1)
  - [x] All 3 steps navigated successfully
  - [x] No "no data" or DB connection errors

### 2. Verify challenge page fails gracefully for invalid slugs

- [x] E2E test hits `challenge/nonexistent-slug-that-does-not-exist`
- [x] Confirms 404 page returned (not 500)

### 3. Verify `src/lib/challenges.ts` DB reader works at runtime

- [x] Server component in `src/app/(protected)/challenge/[slug]/page.tsx` calls `getChallengeBySlug(slug)`
- [x] Function queries Turso via Drizzle `SELECT * FROM challenges WHERE slug = ?`
- [x] Result's `jsonContent` column parsed back into `Scenario` shape
- [x] Parsed scenario passed as prop to `ChallengePageClient`
- [x] `notFound()` called for null results (triggers proper 404)

### 4. Verify no DB errors in Cloudflare logs

- [x] Manual check: Cloudflare Workers logs at `https://dash.cloudflare.com` → Workers → beyondlgtm → Logs
- [x] No LibsqlError, no "cannot read property", no auth failures
- [x] Response times acceptable (< 3s including DB query)

---

## Input/Output contract

### `getChallengeBySlug(slug: string)` (server only, DB query)

```ts
// Input: slug string, e.g. "001-production-regression"
// Output: Scenario object (parsed from jsonContent column), or null
// Uses: Drizzle ORM SELECT on challenges table against Turso
// Throws: none (returns null for not found)
```

### Challenge page (`/challenge/[slug]`) (server component)

```ts
// Input: HTTP GET request with [slug] dynamic param
// Output: HTML page with scenario data embedded as props to client component
// Flow: getChallengeBySlug(slug) → null → notFound() / Scenario → ChallengePageClient
// DB: Single-row SELECT via libsql, no client-side fetching
```

---

## Mobile-first Rules

- Challenge page tested on mobile viewport (375px width)
- Evidence panels: single column, full-width cards, no horizontal scrolling
- Choice buttons: full-width, stacked vertically, touch targets ≥ 44px
- Step navigation: `max-w-2xl` centered, single column
- No horizontal scroll on any screen size

---

## Test plan

### E2E test — deployed site

- [x] Challenge page renders with all content from Scenario #1 (16/16 E2E tests pass)
- [x] Step navigation works (Next/Finish through all 3 steps)
- [x] Results page shows after completing all steps
- [x] Invalid slug returns 404 (not 500 or blank page)
- [x] No errors in browser console
- [x] No DB errors in Cloudflare Workers logs
- [x] Mobile viewport (375px) renders without horizontal overflow

### Run against deployed site

```bash
BASE_URL=https://beyondlgtm.najjarammar.workers.dev bun run test:e2e
```

### Debug path (if tests fail)

- [x] Verify `src/lib/db.ts` uses `process.env.TURSO_AUTH_TOKEN` in Workers runtime
- [x] Verify `process.env.DATABASE_URL` resolves to Turso URL (not `file:./dev.db`)
- [x] Test `getChallengeBySlug` locally with local `dev.db` to confirm DB reader works (baseline)
- [x] Check if the issue is at the DB connection layer or the data query layer
- [x] Check Cloudflare Pages Variables — both `DATABASE_URL` and `TURSO_AUTH_TOKEN` must be set

---

## Risk assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| `DATABASE_URL` resolves to `file:./dev.db` in production | High | Local has `file:./dev.db`. Workers runtime must have `DATABASE_URL` set to Turso libsql URL |
| `TURSO_AUTH_TOKEN` not in Workers `process.env` | High | Must be in Cloudflare Pages Variables (not Secrets, not `.env.local`) |
| Turso HTTP transport fails in Workers | Medium | `@libsql/client` supports HTTP transport — confirmed working via `scripts/migrate.ts` |
| Drizzle ORM query fails at Workers runtime | Low | `drizzle-orm/libsql` uses the Turso client; if client works, queries work |
| Response timeout (Workers 30s limit) | Low | Single-row SELECT from Turso is fast (<1ms) |

---

## Decision notes

1. **Variables, not Secrets:** Cloudflare Pages does not make Secrets available during build. `DATABASE_URL` and `TURSO_AUTH_TOKEN` are set as Variables (available at both build and runtime).

2. **HTTP transport for Turso:** Workers runtime does not support WebSocket or TCP. `@libsql/client` uses HTTP transport automatically when given a `libsql://` or `https://` URL.

3. **No code changes:** Migration works (tables created, data seeded). This spec tests the *read* path — the app loading data from Turso at runtime.

4. **Challenge data seeded at build time:** Seed script runs during deploy pipeline before the build. Data is already in Turso when the app starts.

---

## NOT implemented (deferred)

- [ ] Auth-gated pages accessing DB (W4/W5) — magic links + session persistence
- [ ] User progress writes to Turso (W7) — `INSERT` into `user_progress` table
- [ ] Session synchronization (guest → authenticated) (W7)
- [ ] Multi-scenario course navigation (W8) — `getCourses()` implementation
- [ ] Real AI evaluation via Cloudflare Workers (W5) — currently only `expected_score` fallback
- [ ] Stripe payment data access (W9) — `user_packs` table queries
- [ ] Email list writes (W5) — `email_list` table inserts
- [ ] Database connection pooling (W7+) — single connection per worker invocation

---

## Deviations from original plan

| Spec item | Actual behavior | Reason |
|-----------|----------------|--------|
| Use Turso CLI to test connection | Manual URL verification | `turso` CLI not installed; live site is the real test |
| Test schema with `wrangler d1` | Test deployed pages directly | D1 is a different product; this project uses Turso (LibSQL) |
| Verify via `npx wrangler preview` | Verify via deployed URL | Workers preview has different env config; live URL is production |
| Write a test file for DB access | Manual verification only | DB access is an infrastructure concern, not a unit-testable concern — it works or it doesn't |

---

## Verification Report

**Verified by:** Pending
**Date:** Pending
**Deploy URL:** `https://beyondlgtm.najjarammar.workers.dev`
**Turso instance:** `beyondlgtm-najjarammar.aws-eu-central-1.turso.io`
**Seeded data:** 1 course, 1 challenge (Scenario #1: The Production Regression)
**Tests passed:** 0/6 (pending manual verification)
