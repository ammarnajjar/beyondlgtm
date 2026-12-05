# Spec: Task W3#12/13 - Auth route group with shared Navbar layout

**Phase:** 2 (Challenge Runner, W3)
**Plan reference:** Master Plan Sec 2, task 8 ("/dashboard shell with nav") + task 13 ("(auth)/ route group with header nav")
**Date:** 2026-12-05
**Status:** not-started

---

## What this change brings

- Authenticated pages move into `(auth)/` route group with a shared `layout.tsx`
- Shared layout includes Navbar at top, `<main>` wrapper for children
- Landing (`/`) and login (`/login`) stay at root level — no Navbar
- DashboardPage simplifies: no Navbar import, no Navbar JSX
- Zero runtime cost for auth gating — Next.js resolves routes at build time

**Why route groups over root layout:** Navbar with Logout button should not render on `/login` or `/`. Root layout applies to all routes. Route groups give us auth-gated Navbar with zero runtime overhead, enforced by folder structure.

---

## What it should do

- [ ] Create `src/app/(auth)/layout.tsx` — shared authenticated layout:
  - Renders `<Navbar />` at top
  - Renders `<main className="flex flex-1 bg-zinc-50 px-4 py-12 dark:bg-black">{children}</main>` wrapping children
  - Note: Navbar is already `"use client"`, so it renders correctly nested inside a server component layout. No `"use client"` directive needed on the layout itself.
  - Structure (simple `React.PropsWithChildren` is sufficient, no custom LayoutProps):
    ```tsx
    export default function AuthLayout({ children }: React.PropsWithChildren) {
      return (
        <>
          <Navbar />
          <main className="flex flex-1 bg-zinc-50 px-4 py-12 dark:bg-black">
            {children}
          </main>
        </>
      );
    }
    ```
  - Background color and padding (`bg-zinc-50`, `px-4`, `py-12`) move from DashboardPage to layout (applies to all auth pages)
  - This avoids nested `<main>` elements (invalid HTML5)
- [ ] Move `src/app/dashboard/page.tsx` → `src/app/(auth)/dashboard/page.tsx`:
  - Remove `import { Navbar } from "@/components/Navbar"`
  - Remove `<Navbar />` from JSX (provided by layout)
  - Remove outer `<div className="flex flex-1 flex-col bg-zinc-50 dark:bg-black">`
  - Remove inner `<main className="flex w-full max-w-5xl items-center justify-center mx-auto px-4 py-12">` (wrapping `<div>`)
  - Simplify the remaining wrapper — padding moved to layout, keep centering and max-width:
    ```tsx
    export default function DashboardPage() {
      return (
        <div className="flex w-full items-center justify-center">
          <div className="w-full max-w-md">
            <DashboardContent />
          </div>
        </div>
      );
    }
    ```
- [ ] Move `src/app/dashboard/page.test.tsx` → `src/app/(auth)/dashboard/page.test.tsx`
- [ ] Root layout (`src/app/layout.tsx`) — no changes (no Navbar here)
- [ ] Landing page (`src/app/page.tsx`) — no changes (no Navbar, stays at root)
- [ ] Login page (`src/app/login/page.tsx`) — no changes (no Navbar, stays at root)

---

## Folder structure (after)

```
src/app/
├── layout.tsx                     # Root layout — no Navbar, body class only
├── page.tsx                       # Landing — no Navbar
├── login/
│   └── page.tsx                   # Login — no Navbar
├── (auth)/                        # Route group — invisible in URL
│   ├── layout.tsx                 # Auth layout — Navbar + main wrapper
│   └── dashboard/
│       ├── page.tsx               # Dashboard — Navbar removed, centering only
│       └── page.test.tsx          # Tests — updated
└── challenge/
    └── [slug]/
        └── page.tsx               # (future — would need its own layout, W3#13)
```

Note: `(auth)/` is a Next.js route group — parentheses are stripped from URLs.
`/dashboard` route continues to work at `/dashboard` (not `/auth/dashboard`).

---

## Mobile-first Rules

- Navbar sticky top, unchanged styling (already in Navbar component)
- Route group adds zero layout-specific mobile considerations
- Page-specific mobile rules (max-w-md, centered main) stay in dashboard/page.tsx

---

## NOT included

- [ ] Challenge-specific layout (W3#13, Challenge.tsx — strips Navbar during play)
- [ ] Auth gate on Navbar component itself (W6 — user could be logged in but on /login page)
- [ ] Footer (future phase)
- [ ] Navbar sign-out route protection (fire-and-forget, already implemented)
- [ ] Dynamic route groups for future auth pages (move pages one at a time)

---

## Test plan

### DashboardPage tests (update existing)

- [ ] Move `src/app/dashboard/page.test.tsx` → `src/app/(auth)/dashboard/page.test.tsx`
- [ ] Remove Navbar presence checks from DashboardPage tests
  - "renders Navbar component" test → removed (Navbar is layout responsibility)
  - "renders Navbar" assertion in layout composition tests → removed
- [ ] Update test to verify DashboardContent renders inside correct layout wrapper
  - Check that main element exists (provided by auth layout)
  - Check max-w-md container still renders
- [ ] "Dashboard link has active state" test — still valid (Navbar renders in layout, pathname still matches)

### New layout-level test

- [ ] `src/app/(auth)/layout.test.tsx` — verify:
  - Navbar renders inside auth layout
  - children rendered inside `<main>` element
  - DashboardPage renders correctly within layout wrapper

### Existing tests (must still pass)

- [ ] Navbar tests (22 tests in `src/components/Navbar.test.tsx`) — Navbar renders standalone (no change)
- [ ] DashboardContent tests — no changes (component untouched)
- [ ] All other 63 tests — no changes

### Build verification

- [ ] `bun run build` — verify route `/dashboard` still compiles (route group doesn't change URL)
- [ ] Verify no routes 404 (old dashboard path should still work)
- [ ] Verify login page still accessible at `/login`
- [ ] Verify landing page still accessible at `/`

---

## Risk assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| Route group changes build output | High | Verify `bun run build` output matches expected routes exactly |
| Tests still pass after file move | Medium | Move test file with page. Update assertions for Navbar removal. |
| Challenge route needs different layout | Medium | W3#13 will create its own layout. (auth)/layout is a base, can be overridden per-route |
| Padding moves from page to layout | Low | All auth pages get consistent spacing; page centering stays page-specific |

---

## Verification Report

**Verified by:** (pending)
**Date:** (pending)
**Build:** (pending)
**Lint:** (pending)

### Findings

| Spec Item | File | Method | Result | Notes |
|---|---|---|---|---|
| (filled after implementation) | | | | |

### Issues Found

- (filled after implementation)

### Plan-Drift Notes

- (filled after implementation)

