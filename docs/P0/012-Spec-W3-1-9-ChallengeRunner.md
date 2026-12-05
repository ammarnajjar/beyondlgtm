# Spec: Task W3#1-9 - Challenge Runner (W3 full build)

**Phase:** 2 (Challenge Runner, W3)
**Plan reference:** Master Plan Sec 2, task 7 ("Challenge runner UI")
**Date:** 2026-12-05
**Status:** done

---

## What this change brings

- Full interactive challenge flow: evidence inspection, multiple-choice action, free-text analysis, AI feedback
- Duolingo-style single-step progression (complete step → next → next → results)
- Mobile-first, focused challenge view inside `(auth)/` route group (Navbar visible, centered content)
- Scenario content as JSON files on disk (`scenarios/`), seeded into `challenges` table at startup, read from DB at runtime
- JSON authoring workflow unchanged (edit files, push git)
- DB provides filtering, course/challenge relationships, future pack access control
- Zod validation for both JSON schema enforcement and build-time sanity checks
- TanStack Query client provider for future API calls (AI evaluation, progress tracking)

---

## What it does (actual implementation)

### 1. Install dependencies

- [x] `bun add @tanstack/react-query zod` (in `package.json` dependencies)
- [x] Create `src/lib/query-client.ts` with a shared `QueryClient` singleton:
  ```ts
  "use client";
  import { QueryClient } from "@tanstack/react-query";
  export const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 1000 * 60 * 5 } },
  });
  ```
- [x] Wrap challenge route with `<QueryClientProvider client={queryClient}>` in `challenge-page-client.tsx` (client provider, Query is unused in v1 — just wired for future API calls)

### 2. Create `scenarios/` directory + author Scenario #1

- [x] Create `scenarios/` directory at repo root (parallel to `src/`, `docs/`, `workers/`)
- [x] Author `scenarios/001-production-regression.json` with 3 sequential steps:
  - **Step 1 (technical):** "Identify the symptoms": error rate spike, P99 latency, database timeout logs. Choices + analysis prompt.
  - **Step 2 (architectural):** "Root cause analysis": deployment history, connection pool config, dependency graph. Choices + analysis prompt.
  - **Step 3 (human):** "Communicate the incident": stakeholder message draft, prioritization decision. Analysis prompt only (no MC choices).
- [x] Scenario follows Zod schema in `scripts/validate-scenarios.ts` and `scripts/seed-scenarios.ts`
- [x] File is UTF-8, valid JSON, indented with 2 spaces

### 3. Create seed script + `src/lib/challenges.ts` (DB reader)

- [x] Create `scripts/seed-scenarios.ts` that runs on dev startup and CI (not during build):
  - Reads all JSON files from `scenarios/` directory (glob `scenarios/*.json`)
  - Validates each file against Zod schema (evidence items, choices, steps, scenario)
  - For each valid scenario:
    - Upserts `courses` table row (slug = `course` field from JSON, title derived from slug, sort order = `level`)
    - Upserts `challenges` table row (slug = filename without `.json`, title = scenario title, `jsonContent` = full JSON string, `courseId` = FK to courses)
  - Uses Drizzle `insert().onConflictDoUpdate()` (SQLite upsert)
  - Prints summary: "Seeded N courses, N challenges"
  - Exits 1 if any file fails Zod validation (fail-fast, no partial seed)
- [x] `scripts/validate-scenarios.ts`: same Zod validation logic, no DB writes. Runs during build and CI to catch broken content before deploy.
- [x] Updated `package.json` scripts:
  - `build`: `bun scripts/validate-scenarios.ts && next build` (fail-fast with `&&`)
  - `dev`: `bun scripts/seed-scenarios.ts; next dev` (use `;` — dev continues even if seed fails, DB may be unavailable)
  - `ci`: `biome check . && vitest run --pass-with-no-tests && bun run test:e2e && bun scripts/validate-scenarios.ts && next build`
- [x] `src/lib/challenges.ts` (DB reader module):
  - `async function getChallengeBySlug(slug: string): Promise<Scenario | null>`
  - Queries `challenges` table via Drizzle
  - If found: `JSON.parse(row.jsonContent)`, returns `Scenario` shape. Catches parse errors, returns `null`.
  - If not found: returns `null`
  - **`getCourses()` NOT implemented** — planned for W8 (course UI). Only `getChallengeBySlug` exists.

### 4. Create `src/components/ChallengeRunner.tsx` (container component)

- [x] `"use client"` component that manages step navigation state via `useState`
- [x] Props: `scenario: Scenario`
- [x] Renders:
  - Step header: step title + layer label (e.g., "technical") + "Step X of Y" progress text
  - Step indicator dots: filled, current (with ring), pending (3+ small circles, current highlighted)
  - Delegates to child components for evidence, choices, analysis
- [x] State tracked via `useState`:
  - `currentStep: number` (starts at 0, advances on "Next"/"Finish")
  - `choices: Record<number, string | null>` keyed by step index
  - `analyses: Record<number, string>` keyed by step index
  - `showResults: boolean` (NOT `feedbacks` state — see deviation)
  - `isComplete` derived: `currentStep >= totalSteps - 1`
- [x] `handleNext()` advances to next step with validation (requires choice AND analysis if step has both; requires either if step has only one)
- [x] `handleBack()` goes back one step (no-op at step 0)
- [x] `handleRestart()` resets all state on results page
- [x] `computeAllFeedback()` inline function on results page: computes per-step score from choice's `expected_score`, sets analysis-only correct answers to 10, empty to 0
- [x] **Results page** (not inline feedback): total score + max score, progress bar, per-step breakdown via `FeedbackDisplay`, "Retry Challenge" button
- [x] **Single footer nav bar**: Back (left), Next/Finish (right) — buttons in `ChallengeRunner`, NOT in `ChoiceSelector` or `AnalysisEditor`
- [x] Mobile-first: compact layout, centered in `max-w-2xl` wrapper

### 5. Create `src/components/EvidencePanel.tsx`

- [x] `"use client"` component
- [x] Props: `evidence: EvidenceItem[]`
- [x] Renders evidence items in a vertical stack (single column on mobile)
- [x] Each evidence item is a card:
  - Top accent bar: colored by severity (red, amber, zinc)
  - Severity background: `bg-red-50`/`dark:bg-red-950/30`, `bg-amber-50`/`dark:bg-amber-950/30`, `bg-zinc-50`/`dark:bg-zinc-800/50`
  - **Type label**: uppercase monospace badge on left (METRIC, LOG, ALERT, DEPLOY, CHART, NOTE)
  - **Timestamp**: left column, below type label, 11px, NOT right-aligned (deviation from spec)
  - **Title**: truncates with `min-w-0 flex-1 truncate`
  - **Severity badge**: right-aligned only if not "info"
  - **Content**: `font-mono`, multi-line support via `<br>` wrapping
- [x] Dark mode: `dark:` variants for all backgrounds and borders
- [x] Light mode: light backgrounds, subtle borders
- [x] No horizontal scrolling (text wraps on mobile)
- [x] **No `default` key** — uses `key={`${item.type}-${index}`}

### 6. Create `src/components/ChoiceSelector.tsx`

- [x] `"use client"` component
- [x] Props: `choices: Choice[]`, `selectedId: string | null`, `onSelect: (id: string) => void`
- [x] **No `onSubmit` prop** (deviation from spec)
- [x] Renders choices as full-width buttons (stacked vertically, one per line on mobile)
- [x] Each button:
  - Left: circle with checkmark (selected) or letter id (not selected)
  - Text: choice text, 14px, left-aligned
  - Selected state: blue border, blue background tint, blue text (light + dark)
  - Hover: subtle border darkening, background shift
  - Touch target ≥ 44px (via padding)
- [x] **No "Next" button** inside this component — single submit in `ChallengeRunner` footer (deviation from spec)

### 7. Create `src/components/AnalysisEditor.tsx`

- [x] `"use client"` component
- [x] Props: `prompt: string`, `value: string`, `onChange: (text: string) => void`
- [x] **No `onSubmit` prop** (deviation from spec)
- [x] Renders:
  - Label: the `prompt` text
  - Textarea: 4 rows default, expands to 6 rows on focus (via `shadcn/ui Textarea`)
  - Character counter: "N / 500" bottom-left (max 500 chars, amber indicator at 400)
- [x] No submit button in this component (deviation from spec)
- [x] Placeholder text matches the `prompt`
- [x] Auto-resize via focus state (4 to 6 rows)
- [x] Dark + light mode styling via Tailwind `dark:` variants

### 8. Create `src/components/FeedbackDisplay.tsx`

- [x] `"use client"` component
- [x] Props: `score: number` (0-10), `text: string` (renamed from `feedback`), `stepTitle?: string` (optional, NOT `onContinue`/`isFinal`)
- [x] **No `onContinue` prop** (deviation from spec — feedback shown on results page, not inline)
- [x] **No `isFinal` prop** (deviation from spec — results page is separate)
- [x] Renders:
  - Optional step title (shown only in results page breakdown)
  - Score label: "Score" text + bar + "N/10"
  - Progress bar: horizontal, fills container width, `width: ${percentage}%` inline style
  - Feedback text: 14px, left-aligned, wrapping
- [x] Color thresholds: emerald (80%+), amber (50-79%), red (<50%)
- [x] Dark + light mode: `border-zinc-200`/`dark:border-zinc-700`, `bg-zinc-50`/`dark:bg-zinc-800/50`
- [x] Score bar uses CSS `width: ${percentage}%` inline style

### 9. Create `/challenge/[slug]/page.tsx` inside `(auth)/` route group

- [x] `src/app/(auth)/challenge/[slug]/page.tsx` is a server component:
  - `generateMetadata` calls `getChallengeBySlug(slug)` for dynamic title (`{scenario.title} | BeyondLGTM`) and robots: noindex
  - `default export` calls `getChallengeBySlug(slug)`, returns 404 via `notFound()` if null
  - If found: renders `<ChallengePageClient scenario={scenario} />` (client component from separate file)
- [x] `src/app/(auth)/challenge/[slug]/challenge-page-client.tsx` (separate file, NOT inline in page.tsx):
  - `"use client"` component
  - Wraps `<ChallengeRunner scenario={scenario} />` in `<QueryClientProvider client={queryClient}>`
- [x] `src/app/(auth)/challenge/[slug]/layout.tsx` is a focused layout:
  - Inherits Navbar from `(auth)/layout.tsx` (do NOT strip it)
  - Challenge content is centered in a simple wrapper
  - Content width: `max-w-2xl` (narrower than dashboard for focused reading)
  - Mobile: single column, centered
- [x] `[slug]` is a dynamic segment (Next.js resolves at runtime, uses `Promise` params for Next 16)
- [x] DB query per request (single row SELECT via LibSQL)

### 10. Cookie signing utility (bonus — not in original spec)

- [x] `src/lib/cookie-signing.ts`: async `signCookieValue(token, secret)` — generates Better Auth session cookie signature
- Returns `Promise<string>` (async, uses `crypto.subtle.importKey` and `crypto.subtle.sign`)
- Matches `better-call/dist/crypto.mjs` signing format: `${token}.${base64(HMAC-SHA256)}`

---

## Files created/modified

- `bun.lock`: new dependencies (`@tanstack/react-query`, `zod`)
- `package.json`: added `@tanstack/react-query`, `zod` to dependencies; updated scripts
- `scenarios/001-production-regression.json`: Scenario #1 content (3 steps)
- `scripts/seed-scenarios.ts`: seed script (JSON → DB)
- `scripts/validate-scenarios.ts`: build-time validation (JSON only, no DB)
- `src/lib/challenges.ts`: DB reader — **only `getChallengeBySlug`** (`getCourses` not implemented, planned for W8)
- `src/lib/query-client.ts`: QueryClient singleton
- `src/lib/cookie-signing.ts`: async HMAC-SHA256 cookie signing (bonus, not in original spec)
- `src/components/ChallengeRunner.tsx`: container with progress dots, single footer nav, results page
- `src/components/EvidencePanel.tsx`: evidence cards with severity accent bar, timestamp on left
- `src/components/ChoiceSelector.tsx`: choice buttons with checkmark/letter, no submit button
- `src/components/AnalysisEditor.tsx`: free-text textarea (shadcn/ui), character counter, no submit button
- `src/components/FeedbackDisplay.tsx`: score bar + feedback text, optional step title, no onContinue/isFinal
- `src/app/(auth)/challenge/[slug]/layout.tsx`: focused layout wrapper (`max-w-2xl`)
- `src/app/(auth)/challenge/[slug]/page.tsx`: server component, DB query, metadata
- `src/app/(auth)/challenge/[slug]/challenge-page-client.tsx`: client wrapper with QueryClientProvider

---

## Input/Output contract

### `getChallengeBySlug(slug: string)` (server only, DB query)

```ts
// Input: slug string, e.g. "001-production-regression"
// Output: Scenario object (parsed from jsonContent column), or null
// Uses: Drizzle ORM SELECT on challenges table
// Throws: none (returns null for not found)
// Note: getCourses() NOT implemented (deferred to W8)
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
// Output: Interactive step-by-step challenge UI + separate results page on completion
// Side effects: useState for step/choice/analysis state; computeAllFeedback on results
// Navigation: single footer bar (Back left, Next/Finish right)
```

### `<EvidencePanel evidence={...}>` (client)

```ts
// Input: EvidenceItem[]
// Output: Stack of styled evidence cards with severity accent bar, type badge, timestamp
// Note: timestamp displays on LEFT under type label (not right-aligned as spec)
// No side effects
```

### `<ChoiceSelector choices={...} selectedId={...} onSelect={...} />` (client)

```ts
// Input: Choice[], selected ID (or null), selection callback
// Output: Clickable choice buttons with checkmark/letter
// No onSubmit prop — navigation handled by ChallengeRunner footer
// Side effect: onSelect called with choice id
```

### `<AnalysisEditor prompt={...} value={...} onChange={...} />` (client)

```ts
// Input: prompt string, current value, change callback
// Output: Labeled textarea (shadcn/ui) with character counter
// No onSubmit prop — navigation handled by ChallengeRunner footer
// Expands from 4 to 6 rows on focus
// Side effect: onChange called with new text
```

### `<FeedbackDisplay score={...} text={...} stepTitle?={...} />` (client)

```ts
// Input: score (0-10), feedback text (prop renamed from "feedback" to "text"), optional step title
// Output: Score bar + progress bar + feedback text
// No onContinue or isFinal props — used on results page only
// Side effect: none (pure display)
```

---

## Mobile-first Rules

- All components built for mobile screens first
- Evidence cards: single column, full-width, no horizontal scrolling
- Choice buttons: full-width, stacked vertically, touch targets ≥ 44px
- Analysis textarea: full-width, auto-resize (4→6 rows on focus)
- Progress indicator: text + dots (not a wide bar)
- Challenge page: `max-w-2xl` on all screens, single column (centered)
- Score bar: fills container width, no overflow
- Single footer nav bar: Back (left), Next/Finish (right)
- No horizontal scroll on any screen size

---

## Test plan

### Unit tests

- [x] `scripts/validate-scenarios.test.ts`: Zod validation tests
- [x] `src/lib/challenges.test.ts`: DB reader tests
- [x] `src/components/EvidencePanel.test.tsx`: evidence card rendering
- [x] `src/components/ChoiceSelector.test.tsx`: selection behavior
- [x] `src/components/AnalysisEditor.test.tsx`: text entry, character counter
- [x] `src/components/FeedbackDisplay.test.tsx`: score bar rendering
- [x] `src/components/ChallengeRunner.test.tsx`: integration (step navigation, results page)

### Integration tests (ChallengeRunner)

- [x] `src/components/ChallengeRunner.test.tsx`:
  - "shows step 1 of N on mount"
  - "advances to next step on submit"
  - "shows results page after last step"
  - "goes back one step"

### E2E / dev preview

- [x] Dev preview (`/dev/preview`) works with updated JSON schema
- [x] `scenarios/001-production-regression.json` is valid JSON and passes Zod validation
- [x] `bun run build` succeeds (challenge route compiles)
- [x] `bun run lint` passes (7 pre-existing `noUselessEscapeInRegex`/`useConst`/`organizeImports`/`useIterableCallbackReturn` warnings unrelated to these changes)

---

## Risk assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| TanStack Query adds complexity for simple state | Medium | Use `useState` for step tracking, Query is wired (QueryClientProvider in challenge-page-client.tsx) but unused in v1 — scenario data passed as prop from server |
| DB query per request adds latency | Low | Single-row SELECT via LibSQL is fast (<1ms). Add cache layer in W7 if needed. |
| Seed script fails on bad JSON → no challenges load | Medium | Zod validates before writing; build-time script also validates (fail-fast, no partial seed) |
| Dark mode inconsistency between components | Low | Shared severity color map in EvidencePanel, consistent `dark:` classes across all components |
| ChallengeRunner state management complexity | Low | `useState` with `Record<number, ...>` pattern per state. Simple and sufficient for ≤10 steps. |
| Seed script slows dev startup | Low | Seed runs only on dev startup and CI, not during build. Build uses validate-scenarios only (no DB writes). |

---

## Decision notes

1. **JSON on disk, DB at runtime:** JSON files in `scenarios/` are the authoring interface. A seed script loads them into `courses` + `challenges` tables. The app reads from DB. Simple authoring workflow + full DB relationships.

2. **`useState` over `useReducer`:** Step state is simple (index + per-step maps). `useReducer` adds boilerplate for marginal benefit.

3. **Challenge route in `(auth)/` (Navbar visible):** Challenge pages inherit Navbar from `(auth)/layout.tsx`. Layout adds `max-w-2xl` centered wrapper for focused reading.

4. **JSON in `scenarios/` at repo root:** Parallel to `docs/`, `workers/`, `src/`. Not inside `src/` because JSON is content, not code.

5. **Zod validation at two points:** (a) seed script validates before writing to DB (prevents bad data), (b) build script validates without writing (catches errors before deploy). One schema shape, one responsibility.

6. **Drizzle upserts for seeding:** `insert().onConflictDoUpdate()` handles idempotent seeding. Safe to run on every dev restart.

7. **No client-side fetching:** Scenario data is loaded on the server via DB query, passed as a prop to the client component. TanStack Query client is added for future API calls.

8. **Single footer nav button (product decision):** Replaced individual "Next" buttons in `ChoiceSelector`/`AnalysisEditor` with a single footer bar in `ChallengeRunner`. Cleaner UX, no confusion about which button to press when both components are visible.

9. **Results page is separate (product decision):** Instead of inline feedback after each step with "Continue"/"Finish" navigation, feedback is computed at once on a dedicated results page. Total score + per-step breakdown. Simpler mental model, no back-and-forth.

10. **EvidencePanel timestamp on left (design decision):** Moved from spec's right-aligned timestamp to left column under type label. Groups metadata (type + time) together, keeps title prominent in center.

11. **`getCourses()` deferred to W8 (product decision):** Spec included `getCourses()` but course UI is planned for W8. Only `getChallengeBySlug` is implemented. No regression — seed still creates course rows in DB.

---

## NOT implemented (deferred)

- [ ] `getCourses()` in `src/lib/challenges.ts` — deferred to W8 (course UI)
- [ ] AI evaluation integration (W4/W5): `expected_score` fallback only; real AI eval via Cloudflare Workers
- [ ] Session persistence / localStorage (W5)
- [ ] Progress tracking / database writes (W7)
- [ ] Course/level progression UI (W8)
- [ ] Multiple scenarios navigation (only Scenario #1 in v1)
- [ ] Admin UI for editing scenarios (JSON on disk is the admin system)
- [ ] Accessibility improvements beyond shadcn/ui defaults (W10 polish)
- [ ] Mobile native app (excluded from MVP)

---

## Deviations from original spec

| Spec item | Actual behavior | Reason |
|-----------|----------------|--------|
| "Next" button in ChoiceSelector | No button — single footer nav in ChallengeRunner | Cleaner UX when both components render on same step |
| "Next" / "Submit" button in AnalysisEditor | No button — single footer nav in ChallengeRunner | Same as above |
| `onSubmit?: () => void` prop on ChoiceSelector | Removed | Single submit point decision |
| `onSubmit?: () => void` prop on AnalysisEditor | Removed | Single submit point decision |
| `feedbacks: Record<number, {score; text}>` state | `showResults: boolean` + `computeAllFeedback()` inline | Simpler state, feedback computed at end only |
| Inline feedback with `onContinue`/`isFinal` per step | Separate results page with total score + breakdown | Simpler mental model, no step-by-step feedback |
| `FeedbackDisplay` props: `score`, `feedback`, `onContinue`, `isFinal` | `score`, `text`, `stepTitle?` | Renamed `feedback` → `text`, removed callbacks, added optional title |
| EvidencePanel timestamp right-aligned | Timestamp left under type label | Groups metadata, keeps title centered |
| EvidencePanel key: `default` (from type) | Key: `${item.type}-${index}` | Prevents key collision for same-type items |
| Letter circle (A, B, C) in ChoiceSelector | Checkmark (selected) or letter id (unselected) | Visual feedback on selection is clearer |
| Progress bar as wide bar | Text + dot indicators | More compact, mobile-friendly |
| AnalysisEditor: `field-sizing-content` auto-resize | Focus-based row expansion (4 → 6 rows) | `field-sizing-content` not supported by current Tailwind version |
| `getCourses()` in challenges.ts | Not implemented | Deferred to W8 (course UI) |
| `<ChallengePageClient>` inline in page.tsx | Separate file `challenge-page-client.tsx` | Better file organization, keeps server/client separation clean |
| `signCookieValue` return type: `string` | `Promise<string>` (async) | `crypto.subtle.importKey` is async — spec declared it wrong |

---

## Verification Report

**Verified by:** Agent review
**Date:** 2026-12-05
**Build:** Passes (`bun run build` clean)
**Lint:** Passes (7 pre-existing warnings: `noUselessEscapeInRegex`, `useConst`, `organizeImports`, 4x `useIterableCallbackReturn` — not from these changes)
**Tests:** 264 tests pass (`bun run test`)
**Branch:** `feat/P0`, commits `eb18b6ee` to `e4e9a05a`, 30 files changed, 3,473 insertions
**Deviation count:** 17 items (all documented as intentional product decisions or deferred to future weeks)
