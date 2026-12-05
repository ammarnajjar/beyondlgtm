# BeyondLGTM - Agent Context

> Solo-founder, bootstrapped product. Interactive engineering judgment platform.
> Domain: beyondlgtm.com

## What This Is

BeyondLGTM is a browser-based platform where practicing engineers develop and exercise
**engineering judgment** through realistic, interactive technical challenges. Not LeetCode.
Not an AI interview chatbot. Not a video course.

Engineers inspect simulated evidence, make consequential decisions, observe outcomes, and
receive structured AI-based feedback.

Positioned as **continuous professional development**. Interview preparation is an
acquisition channel, not the product.

## The Core Loop

```
Visitor plays free challenge → AI evaluates free-text answer → signs up → buys pack
```

## Content Model

- **JSON-defined challenges** validated with Zod at load time
- Organized as **courses** containing **levels** (Duolingo-style progression)
- Each challenge has **2-3 sequential steps** with layered depth:
  1. **Technical** - observe symptoms, take action
  2. **Architectural** - root cause, downstream effects
  3. **Human** - leadership, stakeholder communication, team dynamics
- Content is authored by the founder, committed to git as JSON files, deployed as-is
- No admin UI. No visual editor. JSON on disk = admin system.
- ~22-25 hours to author one scenario

### Challenge JSON Structure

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
      "evidence": [ /* metrics, logs, deployment history */ ],
      "choices": [ /* multiple choice with expected_score */ ],
      "ai_evaluation": {
        "rubric": [ /* weighted criteria */ ],
        "system_prompt": "Evaluation persona",
        "temperature": 0.3
      }
    }
  ]
}
```

## Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Frontend** | Next.js 16 + Server Components | Full-stack, TanStack Query, shadcn/ui, edge runtime |
| **Hosting** | Cloudflare Pages | Free tier covers MVP, zero-ops, edge rendering |
| **AI Evaluation** | Cloudflare Workers (paid $5/mo) | 30s timeout needed - Pages caps at 10s |
| **AI Model** | DeepSeek V4.1 Flash via DeepInfra | Most reliable for rubric scoring, ~$0.00028/eval |
| **Database** | Turso (LibSQL) | SQLite-compatible, edge reads, no daily hard caps |
| **ORM** | Drizzle ORM | `drizzle-kit push`, native Better Auth adapter, 7KB bundle |
| **Auth** | Better Auth + magic links (via Resend) | Self-hosted, zero cost, cloudflare-compatible |
| **Payments** | Stripe Managed Payments | Merchant of Record, VAT handling, hosted checkout |
| **UI** | shadcn/ui + Tailwind CSS v4 | Mobile-first, accessible, AI codegen native |
| **Analytics** | Cloudflare Analytics | Free, edge-native |

### Three-Environment AI Strategy

| Environment | Provider | Model | Purpose |
|---|---|---|---|
| Local dev | `AI_PROVIDER=local` | Any local (qwen2.5:14b, llama3.3:8b) | Prompt engineering, rubric iteration |
| Testing | `AI_PROVIDER=openrouter` | `:free` models | Scoring quality validation |
| Production | `AI_PROVIDER=deepinfra` | DeepSeek V4.1 Flash | Real user evaluations |

Provider adapter pattern: one interface, env var dispatch. Same API surface across all three.

### File Structure

```
src/
  ├── app/                        # Next.js App Router
  │   ├── page.tsx                # Landing (static, zero JS)
  │   ├── courses/page.tsx        # Course catalog
  │   ├── challenge/[slug]/page.tsx
  │   ├── dashboard/page.tsx      # Auth required
  │   ├── packs/page.tsx          # Pack listing
  │   ├── login/page.tsx          # Magic link form
  │   └── api/
  │       ├── auth/               # Better Auth Server Actions
  │       ├── challenge/          # Challenge Server Actions
  │       └── webhook/            # Stripe Managed Payments (HMAC-SHA256)
  ├── components/
  │   ├── ChallengeRunner.tsx     # Client component, TanStack Query state
  │   ├── EvidencePanel.tsx       # Metrics as cards, logs as chat bubbles
  │   ├── ChoiceSelector.tsx
  │   ├── AnalysisEditor.tsx      # Free-text input
  │   ├── FeedbackDisplay.tsx
  │   ├── CourseGrid.tsx
  │   ├── PackCard.tsx
  │   └── MagicLinkForm.tsx
  ├── lib/
  │   ├── evaluate.ts             # AI evaluation, provider dispatch
  │   ├── auth.ts                 # Better Auth config
  │   ├── db.ts                   # Drizzle/Turso helpers
  │   └── json.ts                 # JSON loader + Zod validation
  └── scenarios/                  # Challenge JSON files (admin content)
      └── 001-production-regression.json

workers/
  ├── index.ts
  ├── evaluate.ts
  └── lib/
      ├── deepinfra.ts
      ├── openrouter.ts
      ├── local.ts
      └── parse.ts
```

### Data Model (MVP)

8 tables, mostly flat inserts and selects:

- **users** - email, created_at
- **user_sessions** - per challenge, tracks steps_completed, total_score
- **user_step_responses** - per step: choice, analysis_text, ai_score, ai_feedback
- **courses** - slug, title, description, sort_order
- **challenges** - slug, category, difficulty, course_id, level_number, json_content
- **packs** - slug, price, stripe_mp_product_id, courses_included (JSON)
- **user_packs** - 90-day expiration window from purchase
- **user_progress** - user_id + challenge_id composite key, completed/unlocked/score
- **email_list** - leads from free challenges, opt-ins

## Business Model

**B2C first. One-time passes only in v1. No subscription.**

| Product | Price | Notes |
|---|---|---|
| Daily engineering challenge | Free | Acquisition channel, no account needed |
| Challenge pack | €29 one-time | Single-format (incident + code review) |
| Full pack (all courses) | €49 one-time | Complete access at launch |
| Additional scenario packs | €19 one-time | Monthly releases for existing customers |
| 90-day access window | - | Show free challenges after expiration |

### Why One-Time Only

Prepd, Cla64, and nrml all use time-limited passes, not subscriptions. Engineers
resist recurring commitments for practice tools. Pack pricing is simpler to price,
explain, and operate. Add subscription only if analytics show repeat demand.

### Unit Economics (per pack at €29)

| Component | Amount |
|---|---|
| Gross revenue | €29.00 |
| Stripe Managed Payments (~5% + 50¢) | -€1.95 |
| AI cost (~3 steps × $0.00028) | -€0.0008 ≈ €0 |
| **Contribution** | **~€27.00** |

Break-even: 13 pack sales/month (at ~€265 fixed costs).

## Constraints

| Constraint | Value |
|---|---|
| Capacity | 15 hrs/week (~166h dev budget for MVP) |
| Budget | Max €300/mo run rate (target: under €10/mo) |
| Team | Solo founder. No ops experience. |
| Mobile | **Mobile-first. Hard requirement.** |
| Budget | Single developer shipping everything |

## Implementation Order

1. **Week 1-2:** Project setup (Next.js 16, Cloudflare Pages, Drizzle, Turso, Tailwind + shadcn). Author Scenario #1 JSON.
2. **Week 3-4:** Auth (Better Auth + magic links). Guest sessions via localStorage. Dashboard shell.
3. **Week 5:** Challenge runner UI (static render). Evidence panel, choice selector, analysis editor.
4. **Week 6:** Cloudflare Workers AI endpoint. DeepSeek V4.1 Flash integration.
5. **Week 7:** Session persistence (Turso). Guest-to-auth sync.
6. **Week 8-9:** Course/level progression. Dashboard with progress tracking.
7. **Week 10-11:** Stripe Managed Payments (checkout + webhook). 90-day access window.
8. **Week 12:** Author Scenario #2 JSON.
9. **Week 13-14:** Polish. Analytics. Launch.

## Mobile-First Rules

- All components built for mobile screens first
- Evidence panels = cards (never tables)
- Logs = chat bubbles (system left, user right)
- Single-column layouts. No horizontal scrolling
- Touch targets ≥ 44px
- Metrics: 2-col grid on mobile, 4-col on desktop
- Dashboard: stacked cards mobile, grid md+

## Security

| Concern | Mitigation |
|---|---|
| Magic link theft | HTTP-only cookie, 15min TTL, single-use |
| Webhook spoofing | HMAC-SHA256 verification |
| API key exposure | Environment variables only (Workers) |
| SQL injection | Parameterized queries via Drizzle |
| XSS | Server-rendered. No `dangerouslySetInnerHTML` |
| JSON injection | Founder-authored, git-committed, never user input |

## AI Evaluation Design

- **Temperature:** 0.3 for consistency
- **Max tokens:** 300
- **Prompt cache:** DeepInfra caching (system prompt + rubric identical per step)
- **Cost per eval:** ~$0.0002 (1,200 input + 150 output tokens)
- **Cost per session:** ~$0.0006 (3 steps)

### Fallback Behavior

If AI evaluation fails (timeout, rate limit, malformed JSON):
- Return `expected_score` from challenge JSON
- User sees: "Evaluation unavailable. Based on your choice, here's a baseline score."

## Important Context

- **Founder:** Ammar Najjar - Staff Software Engineer, 9+ years experience, engineering leadership since 2024-2025
- **Not for:** automated hiring decisions (EU AI Act compliance - private practice first)
- **Not for:** multi-player, enterprise SSO, video/audio, native mobile apps (MVP excluded)
- **Domain:** beyondlgtm.com
- **Docs:** all in `docs/`

## Agent Guidelines

1. **Reference docs/ first** - P0 workflow (docs/WORKFLOW.md), Master Plan (docs/P0/002-Master-Plan.md), Architecture (docs/Architecture-20261203.md), Tech Stack (docs/Tech-Stack-20261204.md)
2. **Mobile-first in all UI changes** - this is non-negotiable
3. **One-time passes, not subscriptions** - pricing model is locked for v1
4. **JSON content is the admin system** - edit scenarios/ files directly
5. **Keep it simple** - solo founder, 15hrs/week. No over-engineering.
6. **AI is a side concern** - not the core product. Auth and challenge runner are higher priority.
7. **When in doubt, ask** - this doc captures deliberate decisions. If a choice conflicts with it, flag it.
8. **NEVER use em dashes (—)** - Use proper punctuation: periods, semicolons, commas, or parentheses. Rewrite the sentence if needed.

## Tooling Convention

- **Search files:** use `fd` (not `find`)
- **Search text/regex:** use `rg` (not `grep`)
- **Linter:** Biome only (not ESLint)
- **Tests:** `bun run test` (Vitest)
- **Build:** `bun run build`

## Formatting Rules

- **NEVER use em dashes (—).** Use proper punctuation: periods, semicolons, commas, or parentheses. Rewrite if needed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
