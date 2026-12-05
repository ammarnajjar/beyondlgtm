# Spec: Task W3#1-9 - Challenge Runner (W3 full build)

**Phase:** 2 (Challenge Runner, W3)
**Plan reference:** Master Plan Sec 2, task 7 ("Challenge runner UI")
**Date:** 2026-12-05
**Status:** draft

---

## What this change brings

- Full interactive challenge flow: evidence inspection, multiple-choice action, free-text analysis, AI feedback
- Duolingo-style single-step progression (complete step → next → next → feedback)
- Mobile-first, focused challenge view inside `(auth)/` route group (Navbar visible, centered content)
- Scenario content as JSON files on disk (`scenarios/`), seeded into `challenges` table at startup, read from DB at runtime
- JSON authoring workflow unchanged (edit files, push git)
- DB provides filtering, course/challenge relationships, future pack access control
- Zod validation for both JSON schema enforcement and build-time sanity checks
- TanStack Query client provider for future API calls (AI evaluation, progress tracking)

---

## What it should do

### 1. Install dependencies

- [ ] `bun add @tanstack/react-query zod`
- [ ] Create `src/lib/query-client.ts` with a shared `QueryClient` singleton:
  ```ts
  "use client";
  import { QueryClient } from "@tanstack/react-query";
  export const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 1000 * 60 * 5 } },
  });
  ```
- [ ] Wrap challenge route with `<QueryClientProvider client={queryClient}>` in `[slug]/page.tsx` (client provider, Query is unused in v1 — just wired for future API calls)

### 2. Create `scenarios/` directory + author Scenario #1

- [ ] Create `scenarios/` directory at repo root (parallel to `src/`, `docs/`, `workers/`)
- [ ] Author `scenarios/001-production-regression.json` with 3 sequential steps:
  - **Step 1 (technical):** "Identify the symptoms": error rate spike, P99 latency, database timeout logs. Choices: check deployments (correct), restart servers (wrong), scale DB (wrong).
  - **Step 2 (architectural):** "Root cause analysis": deployment history, connection pool config, dependency graph. Choices: connection pool exhaustion (correct), DNS issue (wrong), memory leak (wrong).
  - **Step 3 (human):** "Communicate the incident": stakeholder message draft, prioritization decision. Analysis prompt only (free-text, no MC choices).
- [ ] Scenario follows `Scenario` type in `src/lib/scenario-types.ts` (already defined, no changes needed)
- [ ] File is UTF-8, valid JSON, indented with 2 spaces

### 3. Create seed script + `src/lib/challenges.ts` (DB reader)

- [ ] Create `scripts/seed-scenarios.ts` that runs on dev startup and CI (not during build):
  - Reads all JSON files from `scenarios/` directory (glob `scenarios/*.json`)
  - Validates each file against `Scenario` shape using Zod (same schema as `scenario-types.ts`)
  - For each valid scenario:
    - Upserts `courses` table row (slug = `course` field from JSON, title = human-readable course name, sort order by level)
    - Upserts `challenges` table row (slug = filename without `.json`, title = scenario title, `json_content` = full JSON string, `courseId` = FK to courses)
  - Uses Drizzle `insert().onConflictDoUpdate()` (SQLite upsert)
  - Prints summary: "Seeded N courses, N challenges"
  - Exits 1 if any file fails Zod validation (fail-fast, no partial seed)
- [ ] `scripts/validate-scenarios.ts` (if not already present): same Zod validation logic, no DB writes. Runs during build to catch broken content before deploy.
- [ ] Update `package.json` scripts:
  - `build`: `[ -f scripts/validate-scenarios.ts ] && bun scripts/validate-scenarios.ts && next build`
  - `dev`: `[ -f scripts/seed-scenarios.ts ] && bun scripts/seed-scenarios.ts; next dev` (use `;` — dev should continue even if seed fails, DB may be unavailable)
  - `ci`: `biome check . && vitest run --pass-with-no-tests && bun run test:e2e && [ -f scripts/seed-scenarios.ts ] && bun scripts/seed-scenarios.ts && [ -f scripts/validate-scenarios.ts ] && bun scripts/validate-scenarios.ts && next build`
- [ ] Create `src/lib/challenges.ts` (DB reader module):
  - `async function getChallengeBySlug(slug: string): Promise<Scenario | null>`
  - Queries `challenges` table: `SELECT * FROM challenges WHERE slug = ?`
  - If found: `JSON.parse(row.json_content)`, returns `Scenario` shape. Catches parse errors, returns `null` (not throw).
  - If not found: returns `null`
  - `async function getCourses(): Promise<Course[]>` queries `courses` table ordered by `sortOrder`
  - Zero external dependencies (uses `src/lib/db.ts` singleton + Drizzle)

### 4. Create `src/components/ChallengeRunner.tsx` (container component)

- [ ] `"use client"` component that manages step navigation state via `useState` (scenario data is passed as a prop from the server component, not fetched on the client; QueryClientProvider is wired but unused for step tracking)
- [ ] Props: `scenario: Scenario`
- [ ] Renders:
  - Top progress bar: X/Y steps completed (e.g., "Step 1 of 3" on first step)
  - Step indicator dots: filled, current, pending (3 small circles, current highlighted)
  - Delegates to `<StepView>` for the active step
- [ ] State tracked via `useState` (simple integer index):
  - `currentStep: number` (starts at 0, advances on "Next")
  - `choices: Record<number, string | null>` keyed by step index (tracks selected choice per step)
  - `analyses: Record<number, string>` keyed by step index (tracks free-text analysis per step)
  - `feedbacks: Record<number, { score: number; text: string }>` keyed by step index (persists on back navigation)
  - `isComplete: boolean` (derived: `currentStep >= scenario.steps.length - 1`)
- [ ] `handleNext()` advances to the next step if the current step has a choice selected or analysis written (no-op if nothing entered)
- [ ] `handleBack()` goes back one step (no-op at step 0); `feedbacks` map persists previously recorded feedback for earlier steps
- [ ] Mobile-first: progress bar is compact (text + dots, no wide bars)

### 5. Create `src/components/EvidencePanel.tsx`

- [ ] `"use client"` component
- [ ] Props: `evidence: EvidenceItem[]`
- [ ] Renders evidence items in a vertical stack (single column on mobile)
- [ ] Each evidence item is a card:
  - `type` badge: `[metric]`, `[log]`, `[alert]`, `[deployment]`, `[chart]`, `[note]` (small uppercase monospace label)
  - `title`: semibold, 14px
  - `content`: 13px, `font-mono` for logs/metrics, normal for notes
  - `severity` coloring:
    - `critical`: red border (`border-red-500/30`), red background tint (`bg-red-500/5`)
    - `warning`: amber border (`border-amber-500/30`), amber background tint (`bg-amber-500/5`)
    - `info` / absent: zinc border (`border-zinc-700/50`), zinc background (`bg-zinc-800/30`)
- [ ] In dark mode: darker backgrounds, brighter borders (match dev preview styling)
- [ ] In light mode: lighter backgrounds, subtle borders (use `bg-red-50`, `border-red-200`, etc.)
- [ ] Metric cards use `font-mono` for numbers (P99, error rate, etc.)
- [ ] Log entries show timestamps if present (aligned right, smaller text)
- [ ] Deployment entries show version change (`from X to Y`) format
- [ ] No horizontal scrolling (text wraps on mobile)

### 6. Create `src/components/ChoiceSelector.tsx`

- [ ] `"use client"` component
- [ ] Props: `choices: Choice[]`, `selectedId: string | null`, `onSelect: (id: string) => void`, `onSubmit?: () => void`
- [ ] Renders choices as full-width buttons (stacked vertically, one per line on mobile)
- [ ] Each button:
  - Left: letter circle (A, B, C, D) (blue when selected, zinc when not)
  - Text: choice text, 14px, left-aligned
  - Selected state: blue border (`border-blue-500`), blue background tint (`bg-blue-500/10`), blue text (`text-blue-300`)
  - Hover: subtle border darkening (`border-zinc-600`), background shift
  - Touch target ≥ 44px height
- [ ] "Next" button appears after selection:
  - Blue button (`bg-blue-600`), white text, right-aligned at bottom
  - Disabled until a choice is selected
- [ ] If `onSubmit` is provided, label says "Submit" instead of "Next" (last step)

### 7. Create `src/components/AnalysisEditor.tsx`

- [ ] `"use client"` component
- [ ] Props: `prompt: string`, `value: string`, `onChange: (text: string) => void`, `onSubmit?: () => void`
- [ ] Renders:
  - Label: the `prompt` text (e.g., "What do you think is happening?")
  - Textarea: 8-line height, 13px font, `font-mono` for technical analysis, zinc border, expands on focus
  - Character counter below textarea: "0 / 500" (max 500 chars, soft cap with visual indicator at 400)
  - "Next" / "Submit" button below counter
- [ ] "Next" / "Submit" button disabled if textarea is empty
- [ ] In dark mode: `bg-zinc-800/50`, `border-zinc-700`, `text-zinc-300`
- [ ] In light mode: `bg-white`, `border-zinc-200`, `text-zinc-800`
- [ ] Placeholder text matches the `prompt`
- [ ] Auto-resize textarea up to 12 lines (use `field-sizing-content` from Tailwind v4)

### 8. Create `src/components/FeedbackDisplay.tsx`

- [ ] `"use client"` component
- [ ] Props: `score: number` (0-10 scale), `feedback: string`, `onContinue: () => void`, `isFinal: boolean`
- [ ] Renders:
  - Score bar: horizontal bar 0-10, filled proportionally with color gradient (red at low, amber at mid, green at high)
  - Score label: large number + "/10"
  - Feedback text: 14px, left-aligned, wrapping
  - "Continue" button: "Continue" (not final) or "Finish" (final step)
- [ ] In dark mode: dark backgrounds, bright text
- [ ] In light mode: white backgrounds, dark text
- [ ] Score bar uses CSS `width: ${score * 10}%` inline style (simple, no animation needed for v1)
- [ ] Green threshold: 7+, amber: 4-6, red: 0-3

### 9. Create `/challenge/[slug]/page.tsx` inside `(auth)/` route group

- [ ] Move challenge route under `(auth)/` so Navbar is always visible (consistent with W3#12 decision)
- [ ] `src/app/(auth)/challenge/[slug]/page.tsx` is a server component:
  - `generateMetadata` calls `getChallengeBySlug(slug)` for dynamic title and robots: noindex
  - `default export` calls `getChallengeBySlug(slug)`, returns 404 via `notFound()` if null
  - If found: renders `<ChallengePageClient scenario={scenario} />` (client component)
  - `ChallengePageClient` is a `"use client"` component that wraps `<ChallengeRunner scenario={scenario} />` in `<QueryClientProvider client={queryClient}>`
- [ ] `src/app/(auth)/challenge/[slug]/layout.tsx` is a focused layout (Navbar from parent `layout.tsx` is visible):
  - Inherits Navbar from `(auth)/layout.tsx` (do NOT strip it)
  - Challenge content is centered in the existing `<main>` wrapper from `(auth)/layout.tsx`
  - Content width: `max-w-2xl` (narrower than dashboard for focused reading)
  - Mobile: single column, centered
- [ ] `[slug]` is a dynamic segment (Next.js resolves it at runtime)
- [ ] DB query per request (fast, single row SELECT; add cache later if needed)

---

## Files to create/modify

- `bun.lock`: new dependencies (`@tanstack/react-query`, `zod`)
- `package.json`: add `@tanstack/react-query`, `zod` to dependencies
- `scenarios/001-production-regression.json`: Scenario #1 content (3 steps)
- `scripts/seed-scenarios.ts`: seed script (JSON → DB)
- `scripts/validate-scenarios.ts`: build-time validation (JSON only, no DB)
- `src/lib/challenges.ts`: DB reader (`getChallengeBySlug`, `getCourses`)
- `src/lib/query-client.ts`: QueryClient singleton
- `src/components/ChallengeRunner.tsx`: container with progress, step navigation
- `src/components/EvidencePanel.tsx`: evidence cards (metric, log, alert, etc.)
- `src/components/ChoiceSelector.tsx`: choice buttons, selected state, next/submit
- `src/components/AnalysisEditor.tsx`: free-text textarea, character counter
- `src/components/FeedbackDisplay.tsx`: score bar, feedback text
- `src/app/(auth)/challenge/[slug]/layout.tsx`: focused layout (inherits Navbar from parent)
- `src/app/(auth)/challenge/[slug]/page.tsx`: server component, DB query, metadata
- `src/app/globals.css`: no changes (dark theme is in-component)
- `package.json` scripts: `build` uses `&&` fail-fast with validate-scenarios; `dev` uses `;` to continue even if seed fails; `ci` chains all validation + seed + tests + build with `&&`

---

## Input/Output contract

### `getChallengeBySlug(slug: string)` (server only, DB query)

```ts
// Input: slug string, e.g. "001-production-regression"
// Output: Scenario object (parsed from json_content column), or null
// Uses: Drizzle ORM SELECT on challenges table
// Throws: none (returns null for not found)
```

### `seedScenarios()` (server only, runs on dev startup and CI only)

```ts
// Input: none (reads scenarios/*.json via fs)
// Output: void (writes to courses + challenges tables)
// Uses: Drizzle ORM INSERT ... ON CONFLICT DO UPDATE
// Throws: Error if any JSON file fails Zod validation
```

### `<ChallengeRunner scenario={...}>` (client)

```ts
// Input: pre-loaded Scenario object (no client-side fetching)
// Output: Interactive step-by-step challenge UI
// Side effects: useState for step/choice/analysis/feedback state
```

### `<EvidencePanel evidence={...}>` (client)

```ts
// Input: EvidenceItem[]
// Output: Stack of styled evidence cards
// No side effects
```

### `<ChoiceSelector choices={...} selectedId={...} onSelect={...} />` (client)

```ts
// Input: Choice[], selected ID (or null), selection callback
// Output: Clickable choice buttons
// Side effect: onSelect called with choice id
```

### `<AnalysisEditor prompt={...} value={...} onChange={...} />` (client)

```ts
// Input: prompt string, current value, change callback
// Output: Labeled textarea with character counter
// Side effect: onChange called with new text
```

### `<FeedbackDisplay score={...} feedback={...} onContinue={...} />` (client)

```ts
// Input: score (0-10), feedback text, continue callback, isFinal flag
// Output: Score bar + feedback text + continue button
// Side effect: onContinue called
```

---

## Mobile-first Rules

- All components built for mobile screens first
- Evidence cards: single column, full-width, no horizontal scrolling
- Choice buttons: full-width, stacked vertically, touch targets ≥ 44px
- Analysis textarea: full-width, auto-resize
- Progress bar: compact text + dots (not a wide bar)
- Challenge page: `max-w-2xl` on all screens, single column (centered in Navbar layout)
- Score bar: fills container width, no overflow
- No horizontal scroll on any screen size

---

## Test plan

### Unit tests

- [ ] `scripts/validate-scenarios.test.ts` (or `scripts/test-scenarios.ts`): Zod validation:
  - "loads valid scenario" (pass)
  - "throws on missing title"
  - "throws on invalid layer"
  - "throws on missing steps array"
  - "throws descriptive error on missing file"
- [ ] `src/lib/challenges.test.ts`: DB reader:
  - "returns null for unknown slug"
  - "returns parsed Scenario for known slug (after seed)"
  - "returns courses ordered by sortOrder"
- [ ] `src/components/EvidencePanel.test.tsx`: renders evidence items:
  - "renders metric cards with severity coloring"
  - "renders log entries with timestamps"
  - "renders deployment entries"
- [ ] `src/components/ChoiceSelector.test.tsx`: selection and submission:
  - "renders all choices"
  - "selects choice on click"
  - "disables next when no choice selected"
  - "enables next when choice selected"
- [ ] `src/components/AnalysisEditor.test.tsx`: text entry:
  - "renders textarea with prompt label"
  - "updates on input"
  - "shows character count"
  - "disables submit when empty"
- [ ] `src/components/FeedbackDisplay.test.tsx`: score rendering:
  - "renders score bar with correct width"
  - "shows feedback text"
  - "onContinue called on button click"

### Integration tests (ChallengeRunner)

- [ ] `src/components/ChallengeRunner.test.tsx`:
  - "shows step 1 of N on mount"
  - "advances to next step on submit"
  - "shows feedback after last step"
  - "goes back one step"

### E2E / dev preview

- [ ] Dev preview (`/dev/preview`) still works with updated JSON schema (if schema changes, likely not since types are stable)
- [ ] `scenarios/001-production-regression.json` is valid JSON and passes Zod validation
- [ ] `bun run build` succeeds (challenge route compiles)
- [ ] `bun run lint` passes with zero warnings

---

## Risk assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| TanStack Query adds complexity for simple state | Medium | Use `useState` for step tracking, Query is wired (QueryClientProvider) but unused in v1 — scenario data passed as prop from server |
| DB query per request adds latency | Low | Single-row SELECT via LibSQL is fast (<1ms). Add cache layer in W7 if needed. |
| Seed script fails on bad JSON → no challenges load | Medium | Zod validates before writing; build-time script also validates (fail-fast, no partial seed) |
| Dark mode inconsistency between dev preview and production components | Low | Extract shared color tokens into a single `LAYER_COLORS` map, reuse across components |
| ChallengeRunner state management gets complex (3 steps × 3 states each) | Medium | Use `useState` with `Map<stepIndex, state>` pattern. Not worth `useReducer` complexity. |
| Seed script slows dev startup | Low | Seed runs only on dev startup and CI, not during build. Build uses validate-scenarios only (no DB writes). |

---

## Decision notes

1. **JSON on disk, DB at runtime:** JSON files in `scenarios/` are the authoring interface. A seed script loads them into `courses` + `challenges` tables. The app reads from DB. This gives you the best of both worlds: simple authoring workflow + full DB relationships.
2. **`useState` over `useReducer`:** Step state is simple (index + per-step maps). `useReducer` adds boilerplate for marginal benefit.
3. **Challenge route in `(auth)/` (Navbar visible):** Challenge pages inherit Navbar from `(auth)/layout.tsx` for consistency with all authenticated routes. Layout adds `max-w-2xl` centered wrapper for focused reading inside the existing `<main>` area.
4. **JSON in `scenarios/` at repo root:** Parallel to `docs/`, `workers/`, `src/`. Not inside `src/` because JSON is content, not code. Validation script reads from `scenarios/`.
5. **Zod validation at two points:** (a) seed script validates before writing to DB (prevents bad data), (b) build script validates without writing (catches errors before deploy). One schema, one responsibility.
6. **Drizzle upserts for seeding:** `insert().onConflictDoUpdate()` handles idempotent seeding. Safe to run seed on every dev restart (never on build — build only runs validate-scenarios, no DB writes).
7. **No client-side fetching:** Scenario data is loaded on the server via DB query, passed as a prop to the client component. TanStack Query client is added for future API calls (AI evaluation, progress tracking).

---

## NOT included

- [ ] AI evaluation integration (W4/W5): `expected_score` fallback only
- [ ] Session persistence / localStorage (W5)
- [ ] Progress tracking / database writes (W7)
- [ ] Course/level progression UI (W8)
- [ ] Multiple scenarios navigation (only Scenario #1 in v1)
- [ ] Admin UI for editing scenarios (JSON on disk is the admin system)
- [ ] Accessibility improvements beyond shadcn/ui defaults (W10 polish)
- [ ] Mobile native app (excluded from MVP)
- [ ] Responsive breakpoints beyond mobile-first (no tablet-specific layouts in v1)

---

## Verification Report

(to be filled after implementation)

**Verified by:** [pending]
**Date:** [pending]
**Build:** [pending]
**Lint:** [pending]
