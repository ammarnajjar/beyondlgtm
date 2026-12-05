# BeyondLGTM - Implementation Workflow

> Task-by-task execution loop: plan → spec → approve → implement → review → verify → validate → update → loop.
> Zero tolerance for unplanned deviations. Every change is traceable.

---

## The Loop

Every task follows this cycle:

```
1. PLAN     → Pick one task from the Master Plan (with task number)
2. SPEC     → Write spec with checkboxes in docs/P0/NNN-Spec-W####.md
3. APPROVE  → User reviews and approves spec before implementation
4. IMPLEMENT → Code with atomic commits, each referencing the task number
5. REVIEW   → Checklist audit: paths, structure, patterns, imports, types, no secrets
6. VERIFY   → Audit every spec checkbox against actual codebase, write findings to spec file
7. VALIDATE → Functional checks: tests, build, lint, smoke test
8. UPDATE   → Fix any issues. Write/update testing/<feature>.md. If clean: mark done.
9. LOOP     → If review fails, verify fails, or validate fails: fix and re-loop.
             If all pass: advance to next task.
```

### Rules

1. **One task at a time.** No parallel tasks. No "while we're at it."
2. **Atomic commits.** One commit per task, optionally per sub-step. Message format: `task W<X>#<N>: <description>`.
3. **Spec first.** Never start implementing without a written spec.
4. **User approves spec before implementation.** Never skip this step.
5. **Review after every task.** Checklist audit is mandatory. No skipping.
6. **Verify after every task.** Every spec checkbox must be checked against actual code. Findings written to spec file.
7. **Validate after every task.** Build, lint, functional checks must pass.
8. **Update docs immediately.** If implementation diverged, fix the plan before the next task.
9. **No scope creep.** If you find something you want to add, it goes into a backlog, not the current task.

---

## Phase Structure

| Phase | Plan Reference | Weeks | Budget |
|---|---|---|---|
| Foundation | Master Plan Sec 2 | 1-2 | 30h dev + 22-25h content |
| Challenge Runner | Master Plan Sec 3 | 3 | 18h |
| AI Integration | Master Plan Sec 4 | 4 | 14h |
| Session Persistence | Master Plan Sec 5 | 5 | 14h |
| Progression + Dashboard | Master Plan Sec 6 | 6 | 10h |
| Payments | Master Plan Sec 7 | 7 | 12h |
| Scenario #2 + Polish | Master Plan Sec 8 | 8 | 22-25h |
| Launch Prep | Master Plan Sec 9 | 9 | 5h |

---

## Artifacts

### Task Tracker

See `TODO.md`. Updated after each task is marked done or change-requested.

### Spec Template

```markdown
### Task W<X>#<N>: <Title>

**Plan reference:** Master Plan Sec <X>, task <N>
**Status:** [ ] not started / [in progress] / [done] / [blocked]

**What this change brings:**
- One sentence per value/outcome the change enables for the user or the system
- Focus on *why* not *what* - the business or technical impact

**Files to create/modify:**
- `path/to/file.tsx` - purpose
- `path/to/file.ts` - purpose

**What it should do:**
- One sentence per requirement
- Explicitly state the linting tool (must match Tech Stack doc)

**Input/Output contract:**
- Input: what gets passed in (props, params, env vars)
- Output: what it returns or renders

**Verification:**
- How to check it works (test command, manual step, phase gate criterion)

**NOT included:**
- Explicitly what this task does NOT cover
```

### Change Request Template

```markdown
### CR-<NNN>: <Title>

**Date:** YYYY-MM-DD
**Triggered by:** Task W<X>#<N> or phase review
**Original plan:** What the plan said should happen
**New reality:** What actually happened or is needed
**Reason:** Why the plan needs to change
**Impact:** Effort delta, risk delta, phase delta
**Decision:** [approved] / [rejected] / [deferred to backlog]
```

### Test Cases Template

Each feature gets a markdown file in `testing/` named `<feature-slug>.md`. Written or updated **after** implementation. These are implementation-agnostic scenarios — they describe *what* to test, not *how* to test it. Use them later to write E2E tests.

Format:

```markdown
# Test Cases: <Feature Name>

## Happy Path

### TC-N: <Scenario title>

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | <action> | <result> |

**E2E selector hint**: <selector hints for future automation>

---

## Edge Cases

### TC-N: <Scenario title>
...
```

Rules:
- One file per feature (component, page, or API flow)
- Happy paths first, then validation, then edge cases
- Each TC gets a unique ID (TC-N) for tracing across specs, verification, and E2E
- "E2E selector hint" column documents CSS selectors / role queries for future automation
- Update the file when the feature changes (new validation rules, new flows, etc.)

**When to write**: After implementation and lint/build pass. Do it during the UPDATE step.

**When to update**: When requirements change, bugs are found, or new flows are added.

---

### Verification Template

After implementation, verify every spec checkbox against the actual codebase. Append a **Verification Report** section to the spec file:

```markdown
## Verification Report

**Verified by:** Agent name
**Date:** YYYY-MM-DD
**Build:** `bun run build` - pass/fail + output
**Lint:** `bun run lint` - pass/fail + output
**Tests:** `bun test` - pass/fail (if tests exist)
**Dev:** `bun run dev` - pass/fail + output

### Findings

| Spec Item | File | Method | Result | Notes |
|---|---|---|---|---|
| `package.json` | Read file | PASS | Next.js 16.5.0, bun PM | |
| `biome.json` | Read file | PASS | Linter + formatter + assist | Must match linting tool from Tech Stack |
| `src/app/layout.tsx` | Read file | PASS | Metadata, Geist fonts, body class | |
| `bun run build` | Run command | PASS | 0 errors | |

### Issues Found

- **X issues found** (X fixed, Y remaining)
- [ ] Any remaining issues before advancing to next task
```

**Rules for verification:**
- Every checkbox from the spec must appear in the findings table
- "Method" column describes how it was checked (Read file, Run command, grep, etc.)
- "Result" is PASS or FAIL + fix applied
- "Notes" contains specific details (version numbers, observed output)
- All issues must be fixed before marking task done
- Verification report is committed with the task

**CRITICAL PLAN-DRIFT GUARDRAIL:**
After every task, verify the implementation matches the plan across ALL dimensions — not just "does it work" but "does it match what the plan specified." Check:

1. **Tech Stack alignment** — Every dependency, tool, or framework must match the Tech Stack doc. If Tech Stack says Biome, `biome.json` exists and ESLint files are absent. If Tech Stack says Turso, `turso` CLI appears in dependencies. No silent swaps.
2. **File structure alignment** — Every file exists at the path specified in Master Plan Sec 6. No files created outside the planned structure. No files in unexpected locations.
3. **Configuration alignment** — Build configs, tsconfig, tailwind config, and tool configs match the values specified in the plan. Verify actual values, not just file existence.
4. **Version alignment** — Dependency versions match plan or the latest compatible. No accidentally pinned old versions.
5. **Script alignment** — package.json scripts match planned commands. No leftover scaffold defaults (e.g., `eslint` in lint script when plan says `biome`).
6. **Pattern alignment** — Code follows patterns established in prior tasks. No style drift, no new conventions without updating the plan.
7. **Exclusion alignment** — `.gitignore` ignores exactly what the plan specifies. Nothing extra that hides real files, nothing missing that lets junk through.

**Why this failed before:** Gates checked "lint passes" (functional) instead of "lint is Biome" (plan-compliant). Functional checks are necessary but not sufficient. Plan compliance is a separate check.

---

## Phase Gate Checklist

Each phase has exit criteria. These are **not suggestions**. The phase is not done until all gates pass.

### Phase Gate: Foundation (W1-2)

- [ ] `bunx next build` succeeds with zero errors
- [ ] Better Auth login flow works end-to-end (email → link → cookie → dashboard)
- [ ] CI pipeline blocks on broken scenario JSON
- [ ] Turso database connected and `drizzle-kit push` applies schema
- [ ] Scenario #1 JSON authorable with preview HTML feedback loop
- [ ] Seed script populates courses, challenges, packs
- [ ] Sentry captures a test error in dashboard
- [ ] Mobile layout renders correctly at 375px viewport width

### Phase Gate: Challenge Runner (W3)

- [ ] All 3 steps of Scenario #1 play through with mock scoring
- [ ] Touch targets >= 44px on mobile
- [ ] No horizontal scroll at 375px viewport
- [ ] ChallengeRunner uses TanStack Query for session state
- [ ] Loading states and error states present on all async operations
- [ ] Challenge layout strips nav during play (immersive)

### Phase Gate: AI Integration (W4)

- [ ] All 3 providers (local, openrouter, deepinfra) score Scenario #1 correctly
- [ ] Local provider (`AI_PROVIDER=local`) works in dev
- [ ] Fallback returns `expected_score` on AI timeout
- [ ] Worker endpoint responds within 30 seconds
- [ ] `.env.local`, `.env.test`, `.env.production` all configured

### Phase Gate: Session Persistence (W5)

- [ ] Guest session survives browser refresh and tab close
- [ ] Guest signs up → old progress transfers to Turso
- [ ] Anonymous session linking works (guest creates account → links session)
- [ ] Dashboard shows guest progress after sign-up
- [ ] Edge cases handled: multiple sessions, abandoned sessions, stale localStorage

### Phase Gate: Progression + Dashboard (W6)

- [ ] Free challenge always accessible without pack
- [ ] Paid challenge locked until `user_packs` row exists with `expires_at > NOW()`
- [ ] Dashboard shows correct progress bars and level grid
- [ ] Level unlock logic works (complete step N → unlock step N+1)
- [ ] Dashboard shows "No pack" state with buy CTA

### Phase Gate: Payments (W7)

- [ ] Test checkout with Stripe test mode grants access
- [ ] Webhook processes `payment.succeeded` correctly
- [ ] Dashboard shows pack access after purchase
- [ ] Duplicate webhook calls handled via active pack check
- [ ] Pack expiry shows correct date on dashboard

### Phase Gate: Scenario #2 + Polish (W8)

- [ ] Both scenarios play through end-to-end
- [ ] No console errors in production build
- [ ] Lighthouse mobile score >= 80
- [ ] 404 page present
- [ ] Loading skeletons and empty states on all lists
- [ ] Accessibility pass: ARIA labels, keyboard navigation, focus management
- [ ] All flows tested: guest play, sign-up, purchase, progress, paywall

### Phase Gate: Launch Prep (W9)

- [ ] Production smoke test passes (landing loads, free challenge works)
- [ ] Signup works in production
- [ ] Stripe webhook fires in production
- [ ] Emails send via Resend in production
- [ ] Cloudflare Analytics enabled
- [ ] Custom domain connected (beyondlgtm.com)

---

## Review Checklist

After each task, the review agent checks:

- [ ] All files mentioned in the spec exist at the specified paths
- [ ] No unplanned files created outside the file structure in Master Plan Sec 6
- [ ] No files renamed from or moved away from the file structure
- [ ] Code follows the patterns established in prior tasks (no style drift)
- [ ] All imports reference correct module paths
- [ ] No unused imports or variables
- [ ] TypeScript types are present and consistent
- [ ] No hardcoded credentials, URLs, or API keys
- [ ] No TODO comments left behind (or they are filed in TODO.md)
- [ ] Commit messages follow the convention `task W<X>#<N>: <description>`

---

## Validation Checklist

After each phase, functional validation:

- [ ] All unit tests pass (`bun test`)
- [ ] All E2E tests pass (`bunx playwright test`)
- [ ] Lint passes with zero warnings (`bun run lint`)
- [ ] Scenario validation passes (`bun scripts/validate-scenarios.ts`)
- [ ] Production build succeeds (`bunx next build`)
- [ ] Manual smoke test: core flow works end-to-end
- [ ] Mobile viewport: 375px, 768px, 1024px all render correctly
- [ ] No `console.log` or `debugger` statements in production code
- [ ] `testing/<feature>.md` written or updated for each new feature

---

## Backlog

Items discovered during implementation that are not part of the current task or plan:

- [ ] ...

Move items here. Review at the end of each phase. Decide: include in next phase, defer to v2+, or discard.

---

## Task List

Each task references the Master Plan. Statuses: not-started, in-progress, done, blocked, change-requested.

### Phase 1: Foundation (W1-2)

| # | Task | Spec | Impl | Review | Verify | Validate | Status |
|---|------|------|------|--------|--------|----------|--------|
| W1-2#1 | Create Next.js app skeleton | done | done | done | done | done | done |
| - | Ad-hoc: Install precommit formatting hook | done | done | done | done | done | done |
| W1-2#2 | Install and configure shadcn/ui | done | done | done | done | done | done |
| W1-2#3 | Set up Turso, create .env.local | done | done | done | done | done | done |
| W1-2#4 | Define Drizzle schema (8 tables) |  |  |  |  |  | not-started |
| W1-2#5 | Install Better Auth, configure magic link |  |  |  |  |  | not-started |
| W1-2#7 | Create /login page | done | done | done | done | done | done |
| W1-2#8 | Create /dashboard shell | done | done | done | done | done | done |
| W1-2#9 | Create /courses page |  |  |  |  |  | not-started |
| W1-2#10 | Create / landing page |  |  |  |  |  | not-started |
| W1-2#11 | Create /pricing page |  |  |  |  |  | not-started |
| W1-2#12 | Create /about page |  |  |  |  |  | not-started |
| W1-2#13 | Set up CI pipeline |  |  |  |  |  | not-started |
| W1-2#14 | Create scenarios/ directory |  |  |  |  |  | not-started |
| W1-2#15 | Create preview-scenario.html |  |  |  |  |  | not-started |
| W1-2#15 | Author Scenario #1 JSON |  |  |  |  |  | not-started |
| W1-2#16 | Create validate-scenarios.ts |  |  |  |  |  | not-started |
| W1-2#17 | Create seed.ts |  |  |  |  |  | not-started |
| W1-2#18 | Create wrangler.jsonc |  |  |  |  |  | not-started |
| W1-2#19 | Install TanStack Query |  |  |  |  |  | not-started |
| W1-2#20 | Install and configure Sentry |  |  |  |  |  | not-started |

### Phase 2: Challenge Runner (W3)

| # | Task | Spec | Impl | Review | Verify | Validate | Status |
|---|------|------|------|--------|--------|----------|--------|
| W3#1 | Create ChallengeRunner component |  |  |  |  |  | not-started |
| W3#2 | Build EvidencePanel |  |  |  |  |  | not-started |
| W3#3 | Build ChoiceSelector |  |  |  |  |  | not-started |
| W3#4 | Build AnalysisEditor |  |  |  |  |  | not-started |
| W3#5 | Build FeedbackDisplay |  |  |  |  |  | not-started |
| W3#6 | Create json.ts (scenario loader) |  |  |  |  |  | not-started |
| W3#7 | Wire challenge loading from JSON |  |  |  |  |  | not-started |
| W3#8 | Implement step progression |  |  |  |  |  | not-started |
| W3#9 | Add loading/error/retry states |  |  |  |  |  | not-started |
| W3#10 | Mobile layout polish |  |  |  |  |  | not-started |
| W3#11 | Create /challenge/[slug]/page.tsx |  |  |  |  |  | not-started |
| W3#12 | Create (auth)/ route group with Navbar layout | 011 |  |  |  |  | not-started |
| W3#13 | Create challenge/[slug]/layout.tsx (immersive, no nav) |  |  |  |  |  | not-started |

### Phase 3: AI Integration (W4)

| # | Task | Spec | Impl | Review | Verify | Validate | Status |
|---|------|------|------|--------|--------|----------|--------|
| W4#1 | Create Cloudflare Worker project |  |  |  |  |  | not-started |
| W4#2 | Implement DeepInfra API client |  |  |  |  |  | not-started |
| W4#3 | Implement OpenRouter API client |  |  |  |  |  | not-started |
| W4#4 | Implement Local provider |  |  |  |  |  | not-started |
| W4#5 | Create provider adapter |  |  |  |  |  | not-started |
| W4#6 | Implement prompt construction |  |  |  |  |  | not-started |
| W4#7 | Add JSON parsing/validation of AI response |  |  |  |  |  | not-started |
| W4#8 | Implement fallback behavior |  |  |  |  |  | not-started |
| W4#9 | Connect Worker to Pages |  |  |  |  |  | not-started |
| W4#10 | Test all 3 providers |  |  |  |  |  | not-started |
| W4#11 | Configure env files |  |  |  |  |  | not-started |

### Phase 4: Session Persistence (W5)

| # | Task | Spec | Impl | Review | Verify | Validate | Status |
|---|------|------|------|--------|--------|----------|--------|
| W5#1 | Define guest session shape |  |  |  |  |  | not-started |
| W5#2 | Create session CRUD endpoints |  |  |  |  |  | not-started |
| W5#3 | Implement guest session storage |  |  |  |  |  | not-started |
| W5#4 | Implement guest-to-auth sync |  |  |  |  |  | not-started |
| W5#5 | Implement anonymous session linking |  |  |  |  |  | not-started |
| W5#6 | Wire TanStack Query for session state |  |  |  |  |  | not-started |
| W5#7 | Persist across refresh/close/device |  |  |  |  |  | not-started |
| W5#8 | Handle edge cases |  |  |  |  |  | not-started |

### Phase 5: Progression + Dashboard (W6)

| # | Task | Spec | Impl | Review | Verify | Validate | Status |
|---|------|------|------|--------|--------|----------|--------|
| W6#1 | Implement course loading from DB |  |  |  |  |  | not-started |
| W6#2 | Build level unlock logic |  |  |  |  |  | not-started |
| W6#3 | Update ChallengeRunner access check |  |  |  |  |  | not-started |
| W6#4 | Build dashboard progress display |  |  |  |  |  | not-started |
| W6#5 | Add locked challenge states |  |  |  |  |  | not-started |
| W6#6 | Implement 90-day pack access check |  |  |  |  |  | not-started |
| W6#7 | Add "No pack" state with buy CTA |  |  |  |  |  | not-started |

### Phase 6: Payments (W7)

| # | Task | Spec | Impl | Review | Verify | Validate | Status |
|---|------|------|------|--------|--------|----------|--------|
| W7#1 | Create packs table, seed €29/€49 |  |  |  |  |  | not-started |
| W7#2 | Create Stripe MP products in dashboard |  |  |  |  |  | not-started |
| W7#3 | Wire /pricing to real Stripe checkout |  |  |  |  |  | not-started |
| W7#4 | Generate Stripe checkout URL (Server Action) |  |  |  |  |  | not-started |
| W7#5 | Implement webhook handler |  |  |  |  |  | not-started |
| W7#6 | Add HMAC-SHA256 signature verification |  |  |  |  |  | not-started |
| W7#7 | Handle payment.succeeded → user_pack |  |  |  |  |  | not-started |
| W7#8 | Handle edge cases |  |  |  |  |  | not-started |
| W7#9 | Test webhook locally |  |  |  |  |  | not-started |
| W7#10 | Update dashboard pack status |  |  |  |  |  | not-started |

### Phase 7: Scenario #2 + Polish (W8)

| # | Task | Spec | Impl | Review | Verify | Validate | Status |
|---|------|------|------|--------|--------|----------|--------|
| W8#1 | Author Scenario #2 JSON |  |  |  |  |  | not-started |
| W8#2 | Validate Scenario #2 with Zod + tests |  |  |  |  |  | not-started |
| W8#3 | Polish mobile layouts |  |  |  |  |  | not-started |
| W8#4 | Add loading skeletons and empty states |  |  |  |  |  | not-started |
| W8#5 | Add 404 page |  |  |  |  |  | not-started |
| W8#6 | Accessibility pass |  |  |  |  |  | not-started |
| W8#7 | Performance audit (Lighthouse) |  |  |  |  |  | not-started |
| W8#8 | Test all flows end-to-end |  |  |  |  |  | not-started |
| W8#9 | Deploy to staging, test with real users |  |  |  |  |  | not-started |

### Phase 8: Launch Prep (W9)

| # | Task | Spec | Impl | Review | Verify | Validate | Status |
|---|------|------|------|--------|--------|----------|--------|
| W9#1 | Set up production env vars |  |  |  |  |  | not-started |
| W9#2 | Connect custom domain |  |  |  |  |  | not-started |
| W9#3 | Enable Cloudflare Analytics |  |  |  |  |  | not-started |
| W9#4 | Verify auto-deploy on main push |  |  |  |  |  | not-started |
| W9#5 | Run production smoke test |  |  |  |  |  | not-started |
| W9#6 | Write launch checklist |  |  |  |  |  | not-started |
| W9#7 | Prepare launch content |  |  |  |  |  | not-started |
| W9#8 | Soft launch (friends/colleagues) |  |  |  |  |  | not-started |
| W9#9 | Final fixes, go live |  |  |  |  |  | not-started |
