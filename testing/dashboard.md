# Test Cases: Dashboard Shell

## Happy Path

### TC-1: Dashboard loads for logged-in user

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Dev login (GET /api/auth/dev-login?email=test@example.com) | User created, session cookie set, redirected to /dashboard |
| 2 | Open /dashboard | Navbar visible at top |
| 3 | | Greeting "Welcome, test@example.com" renders |
| 4 | | Empty state message visible: "No progress yet. Play a challenge to get started." |
| 5 | | No errors in console |

**E2E selector hint**: `nav a[href="/"]`, `nav a:has-text("Dashboard")`, `h1:has-text("Welcome")`

---

### TC-2: Dashboard shows sign-in prompt for guest user

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard without login | Navbar visible at top |
| 2 | | Sign-in prompt visible: "Sign in to view your progress" |
| 3 | | "Sign in" button present |
| 4 | | Click "Sign in" button |
| 5 | | Redirects to /login |

**E2E selector hint**: `a[href="/login"]:has-text("Sign in")`, `p:has-text("Sign in to view your progress")`

---

### TC-2a: Sign in button is native <a> tag (hard navigation)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard as guest | Sign-in prompt visible |
| 2 | | Sign-in element is `<a href="/login">` (not Next.js `<Link>`) |
| 3 | | Clicking triggers full page reload to /login |

**Note**: Using `<a>` instead of `<Link>` means the sign-in flow does a hard navigation. This may be intentional for auth flows that need to clear state.

---

### TC-3: Logout from dashboard

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Dev login | At /dashboard, logged in |
| 2 | Click "Logout" button in Navbar | POST /api/auth/sign-out called |
| 3 | | Redirects to / |
| 4 | | Session cookie cleared |
| 5 | | Cannot access /dashboard (should see sign-in prompt) |

**E2E selector hint**: `button:has-text("Logout")`, `window.location.href === "/"`

---

### TC-3a: Logout double-click — idempotent (still redirects once)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Dev login | At /dashboard, logged in |
| 2 | Click "Logout" twice rapidly | |
| 3 | | Redirects to / (once) |
| 4 | | Two POST /api/auth/sign-out requests may fire (race) |

**Note**: Both clicks fire separate fetch calls. The `.catch()` guard prevents unhandled rejections. Both redirects go to `/` — browser handles duplicate navigation gracefully.

---

### TC-3b: Navbar shows Login link for unauthenticated users

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard without login | Navbar visible at top |
| 2 | | "Login" link present in navbar, points to `/login` |
| 3 | | No "Logout" button visible |
| 4 | Click "Login" link | Redirects to /login |

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard with active session | Navbar visible at top |
| 2 | | "Logout" button visible in navbar |
| 3 | | No "Login" link visible |

**Implementation note**: Navbar performs client-side `fetch("/api/auth/get-session", { credentials: "include" })` on mount. Authenticated response → shows Logout button. Non-200 response → shows Login link. Loading state renders a skeleton placeholder during session check.

**E2E selector hint**: `a[href="/login"]:has-text("Login")`, `button:has-text("Logout")`, `nav a:has-text("Dashboard")`

---

### TC-4: Navbar logo links to home

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard | Navbar visible |
| 2 | Click "BeyondLGTM" brand text | Navigates to / |

**E2E selector hint**: `nav a[href="/"]:has-text("BeyondLGTM")`

---

## Loading State

### TC-5: Loading state while fetching session

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard (mock slow /api/auth/get-session) | Loading text "Loading..." appears |
| 2 | | No greeting, no sign-in prompt (indeterminate state) |
| 3 | | Session fetch completes |
| 4 | | Correct state renders (greeting or sign-in prompt) |

**Note**: Simulate by intercepting the fetch to /api/auth/get-session with a delay.

---

## Error Handling

### TC-6: Session fetch fails — treats as guest

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard with session (logged in) | |
| 2 | Mock /api/auth/get-session to return 500 | |
| 3 | | Sign-in prompt shows (same as guest) |
| 4 | | No crash, no unhandled error overlay |

**Note**: Network errors should be caught and treated as no session.

---

### TC-6a: 401 Unauthorized — treats as guest (expired session)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard with session (logged in) | |
| 2 | Mock /api/auth/get-session to return 401 | |
| 3 | | Sign-in prompt shows (same as guest) |
| 4 | | No crash, no error toast |

**Note**: 401 is the more common failure mode (expired session cookie). The `!r.ok` guard covers 400-599.

---

### TC-7: Sign-out fails — still redirects home

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Login, at /dashboard | Click "Logout" |
| 2 | Mock /api/auth/sign-out to return 500 | |
| 3 | | Still redirects to / (redirect is client-side, independent of response) |

**Design decision**: Redirect after sign-out fire-and-forget. Even if sign-out API fails, user is redirected.

---

## Edge Cases

### TC-8: Dashboard with session where user has no name

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Mock /api/auth/get-session returns user with empty name | |
| 2 | | Greeting shows "Welcome, " or "Welcome, user@example.com" |
| 3 | | No broken UI, no "undefined" in text |

**Note**: Better Auth sets user.name from email if not provided. Verify actual behavior.

---

### TC-8a: User name is null — no "null" or "undefined" text in greeting

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Mock /api/auth/get-session returns user with name: null | |
| 2 | | Greeting shows without "null" or "undefined" text |
| 3 | | React renders null as empty string in JSX |

**Note**: React treats `null` and `undefined` identically in JSX text nodes — both render as empty string.

---

### TC-9: Already logged in revisits /dashboard

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Login, visit /dashboard, logout | Session cleared |
| 2 | Navigate to /dashboard again | Shows sign-in prompt |
| 3 | Login again | Goes to /dashboard, greeting shows |

---

### TC-10: Navbar active state on /dashboard

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard | "Dashboard" link has active visual state (bold, different color) |

**Note**: Currently hardcoded as active since Navbar only lives on /dashboard. Future pages will need dynamic active detection.

---

## Security

### TC-11: XSS safety — user name in greeting

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Mock /api/auth/get-session returns user with name `<script>alert(1)</script>` | |
| 2 | Open /dashboard | Script does not execute |
| 3 | | Text renders as literal string |

**Note**: React auto-escapes JSX text content. The risk is if user.name contains raw HTML stored in DB.

---

### TC-12: Session cookie not sent to wrong origin

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Dev login at localhost | Cookie is httpOnly |
| 2 | | Cookie not accessible via JavaScript (window.cookie undefined) |
| 3 | | GET /api/auth/get-session still receives cookie (browser auto-sends) |

---

## Mobile-first

### TC-13: Dashboard at 375px viewport (mobile)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard at 375px viewport | |
| 2 | | Navbar fits without horizontal scroll |
| 3 | | "BeyondLGTM" text + "Dashboard" link + "Logout" button all visible |
| 4 | | Content centered, max-width respected |
| 5 | | Touch targets >= 44px |
| 6 | | No overflow |

---

### TC-14: Dashboard at 768px viewport (tablet)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard at 768px viewport | |
| 2 | | Content centered with appropriate padding |
| 3 | | No layout shift or overflow |

---

### TC-15: Dashboard at 1280px viewport (desktop)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard at 1280px viewport | |
| 2 | | Navbar max-width 896px centered (max-w-5xl) |
| 3 | | Content max-width 448px centered (max-w-md) |
| 4 | | Appropriate whitespace padding |

---

## Dark Mode

### TC-16: Dashboard renders in dark mode

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard with dark mode enabled | |
| 2 | | Navbar: black bg, white text, zinc-800 border |
| 3 | | Greeting text: zinc-50 on black bg |
| 4 | | Empty state text: zinc-400 on black bg |
| 5 | | Sign-in prompt link/button visible and readable |
| 6 | | No contrast issues |

---

### TC-17: Dark mode toggles correctly

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /dashboard in light mode | White bg navbar |
| 2 | Toggle system to dark mode | Navbar transitions to black bg |
| 3 | | All text remains readable |

---

## E2E Test Mapping (future Playwright)

| TC ID | Playwright test name |
|-------|---------------------|
| TC-1 | `dashboard-logged-in.spec.ts: logged in shows greeting` |
| TC-2a | `dashboard-guest.spec.ts: sign-in is native <a> tag` |
| TC-3a | `dashboard-logout.spec.ts: double-click logout idempotent` |
| TC-6a | `dashboard-errors.spec.ts: 401 Unauthorized treats as guest` |
| TC-8a | `dashboard-edge-cases.spec.ts: null name renders without "null"` |
| TC-5 | `dashboard-loading.spec.ts: loading state while fetching session` |
| TC-6 | `dashboard-errors.spec.ts: session fetch failure treats as guest` |
| TC-11 | `dashboard-security.spec.ts: XSS in user name` |
| TC-13 | `dashboard-responsive.spec.ts: mobile viewport no overflow` |
| TC-16 | `dashboard-dark-mode.spec.ts: dark mode renders correctly` |
| TC-3b | `dashboard.spec.ts: navbar Login for unauthenticated, Logout for authenticated` |
