# Test Cases: Challenge Runner

## Happy Path

### TC-1: Full challenge flow - complete all 3 steps

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Dev login (GET /api/auth/dev-login?email=test@example.com) | Session cookie set, at /login |
| 2 | Navigate to /challenge/001-production-regression | Challenge runner loads with Step 1 |
| 3 | | Header shows "Identify the symptoms" and "technical" label |
| 4 | | Progress text shows "Step 1 of 3" |
| 5 | | Three step dots visible: first is blue with ring, two others are gray |
| 6 | | Evidence panel renders with 5 items (2 metrics, 2 logs, 1 alert) |
| 7 | | Choice selector shows 3 options with radio buttons A, B, C |
| 8 | | Analysis textarea is visible below choices |
| 9 | | "Next" button is disabled (no answer yet) |
| 10 | Select choice A ("Check recent deployment history") | Choice A is highlighted with blue border and background |
| 11 | Type analysis in textarea: "Error rate spike correlates with deployment at 08:05 UTC" | Text appears in textarea, char count shows ~69 / 500 |
| 12 | Click "Next" button | Navigation succeeds, moves to Step 2 |

**E2E selector hint**: `h2:has-text("Identify the symptoms")`, `p:has-text("Step 1 of 3")`, `button:has-text("Next")`, `textarea`, `ul[aria-label="Step progress"] li:first-child`

---

### TC-2: Step 2 - architectural layer

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Complete step 1 as in TC-1 (steps 1-12) | At Step 2 |
| 2 | | Header shows "Root cause analysis" and "architectural" label |
| 3 | | Progress text shows "Step 2 of 3" |
| 4 | | First two step dots are filled blue, third is gray |
| 5 | | Evidence panel renders with 5 new items (1 deployment, 3 logs, 1 note) |
| 6 | | Choice selector shows 3 new options |
| 7 | | Analysis textarea is visible |
| 8 | Select choice A ("Connection pool exhaustion caused by slow queries") | Choice A is highlighted with blue border |
| 9 | Type analysis | Textarea accepts input, char counter updates |
| 10 | Click "Next" button | Navigation succeeds, moves to Step 3 |

---

### TC-3: Step 3 - human layer, analysis only

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Complete steps 1 and 2 as in TC-1 and TC-2 | At Step 3 |
| 2 | | Header shows "Communicate the incident" and "human" label |
| 3 | | Progress text shows "Step 3 of 3" |
| 4 | | All three step dots are filled blue |
| 5 | | Evidence panel renders with 3 items (1 note, 1 metric, 1 alert) |
| 6 | | No choice selector (step 3 has only analysis_prompt, no choices) |
| 7 | | Analysis textarea is visible with prompt: "Draft a brief incident update..." |
| 8 | Type analysis response | Textarea accepts input |
| 9 | | "Next" button is enabled once text is entered |
| 10 | Click "Next" button | Moves to final state (all steps complete) |
| 11 | | Feedback cards appear for all 3 completed steps |
| 12 | | Each feedback shows a score (e.g., 10/10 for correct choices) |
| 13 | | Each feedback shows feedback text |

---

## Back Navigation

### TC-4: Navigate back to previous steps

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Complete step 1, advance to step 2 | At Step 2 |
| 2 | Click "Back" button in footer | Returns to Step 1 |
| 3 | | Header shows "Identify the symptoms" |
| 4 | | Progress text shows "Step 1 of 3" |
| 5 | | Previously selected choice (A) is still selected |
| 6 | | Previously entered analysis text is preserved |
| 7 | | First step dot is blue with ring, second is blue filled, third is gray |
| 8 | | "Back" button is disabled (cannot go back from step 1) |
| 9 | Advance to step 3, then back to step 2 | Returns to Step 2 with preserved state |
| 10 | | Previously selected choice (A) still selected |
| 11 | | Previously entered analysis still visible |

---

### TC-5: Navigate back from step 2, change answer

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Complete step 1, advance to step 2 | At Step 2 |
| 2 | Select choice B | Choice B highlighted |
| 3 | Click "Next" | Proceeds to step 3 |
| 4 | Click "Back" | Returns to Step 2 |
| 5 | | Choice B is still selected |
| 6 | Change selection to choice A | Choice A now highlighted, B is deselected |
| 7 | Click "Next" | Proceeds to step 3 |
| 8 | | Feedback for step 2 reflects choice A's expected_score (10), not B's (2) |

---

## Evidence Panel

### TC-6: Evidence panel renders all evidence types

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /challenge/001-production-regression | Step 1 loads |
| 2 | | Metric cards render with emoji 📊 (2 items) |
| 3 | | Log cards render with emoji 📋 (2 items) |
| 4 | | Alert card renders with emoji 🔔 (1 item) |
| 5 | | Each card shows correct title and content |
| 6 | | Severity badges render: "critical" in red, "warning" in amber |
| 7 | | No content is truncated |
| 8 | | Error Rate card shows "Current: 12.4%, Baseline: 0.3%, Threshold: 5%" |
| 9 | | P99 Latency card shows "Current: 2,840ms, Baseline: 180ms" |

---

### TC-7: Evidence panel in step 2 - different evidence types

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Complete step 1, advance to step 2 | Step 2 loads |
| 2 | | Deployment card renders with emoji 🚀 |
| 3 | | Note card renders with emoji 📝 |
| 4 | | Connection pool config log is visible with correct values |
| 5 | | Query performance changes log is visible |
| 6 | | Dependency graph is visible |

---

### TC-8: Evidence panel in step 3 - human layer evidence

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Complete steps 1 and 2, advance to step 3 | Step 3 loads |
| 2 | | Note card shows "Stakeholders to notify" |
| 3 | | Metric card shows "Business Impact" with revenue at risk |
| 4 | | Alert card shows Slack channel message with timestamp |
| 5 | | No choice selector (step 3 is analysis-only) |

---

## Choice Selection

### TC-9: MC choice selection and visual feedback

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open step 1 | 3 choices visible: A, B, C |
| 2 | | All choices have unselected radio circles with letter labels |
| 3 | | Choice borders are neutral (zinc-200) |
| 4 | Click choice B | Choice B highlighted with blue border and blue-tinted background |
| 5 | | Radio circle for B is filled blue with checkmark |
| 6 | | Other choices return to neutral state |
| 7 | Click choice C | Selection moves to C |
| 8 | | Choice B is no longer highlighted |
| 9 | | "Next" button becomes enabled (blue, clickable) |

---

### TC-10: Submit button in ChoiceSelector component

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open step 1 | ChoiceSelector renders with choices and submit button |
| 2 | | "Submit" button is disabled (no selection made) |
| 3 | Select a choice | "Submit" button becomes enabled |
| 4 | Click "Submit" | Triggers handleNext in ChallengeRunner |
| 5 | | If step has analysis_prompt, analysis textarea also required |
| 6 | | Advances to next step if both choice and analysis are provided |

---

### TC-11: Step with no choices (step 3 only has analysis)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Complete steps 1 and 2, advance to step 3 | Step 3 loads |
| 2 | | No choice selector renders (no choices array in step 3) |
| 3 | | Analysis editor is visible with prompt |
| 4 | | "Next" button in AnalysisEditor is disabled (empty text) |
| 5 | Type analysis text | "Next" button becomes enabled |
| 6 | Click "Next" | Advances to final state |

---

## Analysis Editor

### TC-12: Analysis editor input and character limit

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open any step with analysis_prompt | Textarea is visible |
| 2 | | Placeholder text matches the analysis_prompt |
| 3 | | Default rows = 4 (collapsed state) |
| 4 | Focus the textarea | Rows expand to 6 (focused state) |
| 5 | Blur the textarea | Rows collapse back to 4 |
| 6 | | Char counter shows "0 / 500" |
| 7 | Type 400 characters | Char counter shows "400 / 500" |
| 8 | | Counter text color remains zinc-400 |
| 9 | Type 100 more characters (total 500) | Char counter shows "500 / 500" |
| 10 | | Counter text color changes to amber-500 (approaching limit) |
| 11 | Type one more character | Input is capped at 500 characters |

---

### TC-13: Analysis text preservation across navigation

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Enter analysis text in step 1 | Text saved in state |
| 2 | Click "Next", advance to step 2 | Step 2 loads |
| 3 | Click "Back", return to step 1 | |
| 4 | | Previously entered analysis text is still visible in textarea |
| 5 | | Char counter reflects correct count |
| 6 | Modify text | New text is saved |

---

## Feedback Display

### TC-14: Feedback renders after completing all steps

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Complete all 3 steps (TC-1, TC-2, TC-3) | Final state renders |
| 2 | | Feedback card appears for step 1 |
| 3 | | Score bar shows percentage fill based on score |
| 4 | | Score label shows "X/10" |
| 5 | | Feedback text is displayed below the score bar |
| 6 | | Bar color is emerald-500 for score >= 8 (score 10/10) |
| 7 | | All 3 feedback cards are visible |
| 8 | | No console errors |

---

### TC-15: Feedback colors by score

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Complete step with score 10 | Score bar is emerald-500 (green) |
| 2 | Complete step with score 2 | Score bar is red-500 |
| 3 | Complete step with score 5 | Score bar is amber-500 |

**Note**: Score mapping: `score / 10 * 100%` determines percentage. Color thresholds: >= 80% emerald, >= 50% amber, < 50% red.

---

## Edge Cases

### TC-16: Submit with choice but no analysis (both required)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open step 1 | Choice selector and analysis editor visible |
| 2 | Select a choice only | No explicit validation error shown (guard is in handleNext) |
| 3 | Click "Next" | `handleNext` checks `hasChoice && hasAnalysis` |
| 4 | | If analysis is empty, advancement is blocked |
| 5 | | "Next" button stays in current state |

**Note**: The guard `if (!hasChoice && !hasAnalysis) return` blocks advancement only if BOTH are empty. If one is filled, advancement proceeds. Verify actual behavior matches spec intent.

---

### TC-17: Back button disabled at step 1

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open challenge at step 1 | "Back" button is present in footer |
| 2 | | Button has `disabled` attribute |
| 3 | | Button is visually faded (opacity-30) |
| 4 | | Clicking "Back" does nothing |

---

### TC-18: Challenge not found (invalid slug)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to /challenge/nonexistent-slug | 404 page renders |
| 2 | | "Challenge Not Found" title in metadata |
| 3 | | Next.js notFound() handler triggered |

---

### TC-19: Challenge page without login (unauthenticated)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /challenge/001-production-regression without login | |
| 2 | | Challenge page may render (scenario data is public JSON) |
| 3 | | Or redirect to login (depending on route group auth config) |

**Note**: Challenge route is under `(auth)/` group. Verify if middleware requires auth or if challenge data is intentionally public for guest users.

---

### TC-20: Rapid double-click on Next button

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | At any step with both choice and analysis | Both inputs filled |
| 2 | Click "Next" twice rapidly | |
| 3 | | Advances to next step (once) |
| 4 | | No duplicate state mutations or errors |
| 5 | | No double feedback cards rendered |

**Note**: `handleNext` sets feedback then increments step. Double-click could theoretically set feedback twice (same value) and increment twice. Check if `isComplete` guard prevents this.

---

### TC-21: Step with no evidence items

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Scenario where step has empty evidence array | EvidencePanel component is not rendered (conditional render) |
| 2 | | No error, no broken layout |
| 3 | | Choice selector or analysis editor still visible |

**Note**: Code uses `{step.evidence.length > 0 && <EvidencePanel ... />}`. Empty evidence means no evidence panel renders.

---

## Mobile-first

### TC-22: Challenge runner at 375px viewport (mobile)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open challenge at 375px viewport | |
| 2 | | Header fits without horizontal scroll |
| 3 | | Step title and progress text are visible |
| 4 | | Evidence cards stack vertically |
| 5 | | Choice options stack vertically |
| 6 | | Choice text wraps properly |
| 7 | | Textarea is full width |
| 8 | | "Next" button is full width or right-aligned |
| 9 | | "Back" and "Next" buttons in footer are visible |
| 10 | | Touch targets >= 44px (choice buttons, buttons) |
| 11 | | No horizontal overflow |
| 12 | | No text clipping in evidence content |

---

### TC-23: Challenge runner at 768px viewport (tablet)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open challenge at 768px viewport | |
| 2 | | Content centered with appropriate padding |
| 3 | | Evidence cards still stack vertically |
| 4 | | Choice selectors are wider, more readable |
| 5 | | No layout shift or overflow |

---

### TC-24: Challenge runner at 1280px viewport (desktop)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open challenge at 1280px viewport | |
| 2 | | Content is centered, not stretched full-width |
| 3 | | Evidence content is readable (monospace text not overly wide) |
| 4 | | Step dots are centered or left-aligned consistently |
| 5 | | Footer navigation is properly spaced |

---

## Dark Mode

### TC-25: Challenge runner renders in dark mode

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open challenge with dark mode enabled | |
| 2 | | Step title: zinc-100 on dark bg |
| 3 | | Layer label: zinc-400 |
| 4 | | Progress text: zinc-400 |
| 5 | | Completed dots: zinc-600 (unfilled) |
| 6 | | Evidence cards: dark backgrounds (red-950/20, amber-950/10, blue-950/5) |
| 7 | | Choice buttons: zinc-800/50 bg, zinc-700 border |
| 8 | | Selected choice: blue-950/40 bg, blue-500 border |
| 9 | | Textarea: dark bg, readable text |
| 10 | | Feedback card: zinc-800/50 bg |
| 11 | | No contrast issues |

---

### TC-26: Dark mode toggle during challenge

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open challenge in light mode | Light theme renders |
| 2 | Toggle system to dark mode | All elements transition to dark theme |
| 3 | | No layout shift during transition |
| 4 | | All text remains readable |
| 5 | | Evidence card borders and backgrounds update correctly |

---

## Navigation State

### TC-27: Step dots reflect progress accurately

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | At step 1 | Dot 0: blue ring, Dot 1: gray, Dot 2: gray |
| 2 | Advance to step 2 | Dot 0: solid blue, Dot 1: blue ring, Dot 2: gray |
| 3 | Advance to step 3 | Dot 0: solid blue, Dot 1: solid blue, Dot 2: blue ring |
| 4 | Back to step 2 | Dot 0: solid blue, Dot 1: blue ring, Dot 2: gray |
| 5 | Back to step 1 | Dot 0: blue ring, Dot 1: solid blue, Dot 2: gray |

**Note**: The logic uses `i < currentStep` for solid fill and `i === currentStep` for ring. Going back does NOT un-fill dots.

---

### TC-28: Progress text updates correctly

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | At step 1 | Progress text: "Step 1 of 3" |
| 2 | Advance to step 2 | Progress text: "Step 2 of 3" |
| 3 | Advance to step 3 | Progress text: "Step 3 of 3" |
| 4 | Back to step 2 | Progress text: "Step 2 of 3" |
| 5 | Back to step 1 | Progress text: "Step 1 of 3" |

---

## Error Handling

### TC-29: Scenario JSON validation fails

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Scenario file has invalid JSON | Build-time Zod validation catches error |
| 2 | | Build fails with validation error message |
| 3 | | No runtime crash (validation is at build/import time) |

---

### TC-30: Evidence content with special characters

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Evidence contains HTML entities, `<`, `>`, `&` | Content renders as plain text |
| 2 | | No HTML injection |
| 3 | | Content is readable |

**Note**: React auto-escapes JSX text content. The `<pre>` rendering in `formatContent` uses text nodes, not `dangerouslySetInnerHTML`.

---

## E2E Test Mapping (future Playwright)

| TC ID | Playwright test name |
|-------|---------------------|
| TC-1 | `challenge-runner.spec.ts: full 3-step progression` |
| TC-3 | `challenge-runner.spec.ts: step 3 analysis-only flow` |
| TC-4 | `challenge-runner.spec.ts: back navigation preserves state` |
| TC-5 | `challenge-runner.spec.ts: navigate back and change answer` |
| TC-6 | `challenge-runner.spec.ts: evidence panel renders all types` |
| TC-9 | `challenge-runner.spec.ts: MC choice selection visual feedback` |
| TC-12 | `challenge-runner.spec.ts: analysis editor character limit` |
| TC-14 | `challenge-runner.spec.ts: feedback renders after completion` |
| TC-16 | `challenge-runner.spec.ts: submit requires both choice and analysis` |
| TC-17 | `challenge-runner.spec.ts: back button disabled at step 1` |
| TC-18 | `challenge-runner.spec.ts: invalid slug shows 404` |
| TC-20 | `challenge-runner.spec.ts: double-click Next is idempotent` |
| TC-22 | `challenge-runner-responsive.spec.ts: mobile viewport no overflow` |
| TC-25 | `challenge-runner-dark-mode.spec.ts: dark mode renders correctly` |
| TC-27 | `challenge-runner-state.spec.ts: step dots reflect progress` |
| TC-28 | `challenge-runner-state.spec.ts: progress text updates` |
