# Test Cases: Login Feature

## Happy Path

### TC-1: Dev login redirects to dashboard

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login | Page loads with email input, "Send magic link" button |
| 2 | Enter valid email (e.g., dev@example.com) | Value appears in input field |
| 3 | Click "Send magic link" | Redirects to /dashboard |

**E2E selector hint**: `input[type="email"]`, `button:has-text("Send magic link")`, `/dashboard`

---

### TC-2: Prod email submission shows success message

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login (hostname is not localhost) | Page loads |
| 2 | Enter valid email | Value appears in input |
| 3 | Click "Send magic link" | Success message "Check your email for the sign-in link." appears |
| 4 | | Input field is cleared |
| 5 | | Button is no longer in loading state |

---

### TC-3: Landing page login link works

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open / (landing page) | Logo, tagline, "Sign in" link visible |
| 2 | Click "Sign in" link | Redirects to /login |

---

## Validation

### TC-4: Empty email rejected

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login | Form visible |
| 2 | Leave email empty | |
| 3 | Click "Send magic link" | Error "Email is required" appears in red |
| 4 | | Form stays on page (no crash, no redirect) |

---

### TC-5: Invalid email format rejected

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login | Form visible |
| 2 | Enter "not-an-email" | |
| 3 | Click "Send magic link" | Error "Enter a valid email address" appears in red |

---

### TC-6: Email with trailing whitespace accepted (browser native)

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login | Form visible |
| 2 | Enter "user@example.com " (trailing space) | Browser may auto-trim; if not, regex should still match |
| 3 | Click "Send magic link" | Submission accepted (email sent or dev redirect triggers) |

**Note**: This tests browser native `type="email"` validation. If the input uses `required` attribute, the browser handles trimming.

---

## Loading State

### TC-7: Button disabled during submission

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login | Enter email |
| 2 | Click "Send magic link" | Button text changes to "Sending..." |
| 3 | | Button is visually disabled (greyed out) |
| 4 | | Cannot re-trigger submission |

---

### TC-8: Multiple rapid clicks are safe

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login | Enter email |
| 2 | Click "Send magic link" 3 times rapidly | Only one submission fires (loading guard prevents re-entry) |

---

## Edge Cases

### TC-9: Network error shows generic message

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login (prod mode) | |
| 2 | Enter email, submit | API call fails (timeout, network down, 500) |
| 3 | | Error message appears: "Network error" or server-specific message |
| 4 | | Button returns to normal state (enabled, "Send magic link") |

---

### TC-10: Server error with custom message

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login (prod mode) | |
| 2 | Enter email, submit | API returns 500 with body `{"message": "Service unavailable"}` |
| 3 | | Error message: "Service unavailable" |

---

### TC-11: Dev mode ignores email value

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login on localhost | |
| 2 | Enter any email (valid or not) | |
| 3 | Click "Send magic link" | Dev endpoint called with email as query param |
| 4 | | Redirects to /dashboard regardless of email format |

**Verification**: Dev flow should use `GET /api/auth/dev-login?email=...`, not validate format.

---

### TC-12: Already logged in revisits /login

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Login via magic link | Redirected to /dashboard |
| 2 | Navigate manually to /login | Either stays on /login or redirects to /dashboard |

**Decision needed**: Should /login auto-redirect if user already has a session? If yes, implement check. If no, show the same form.

---

### TC-13: XSS safety — malicious input in email

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login | |
| 2 | Enter `<script>alert(1)</script>` in email | Script does not execute |
| 3 | Submit | Either rejected by validation or sanitized before API call |

**Note**: React auto-escapes JSX text content. The real risk is in the URL query param passed to dev-login endpoint. Verify that `encodeURIComponent` is used.

---

### TC-14: Mobile viewport — touch targets

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login at 375px viewport | |
| 2 | | Email input height >= 44px |
| 3 | | "Send magic link" button height >= 44px, full width |
| 4 | | No horizontal scroll |

---

### TC-15: Dark mode renders correctly

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login with dark mode enabled | |
| 2 | | Input, button, error text, success text all visible and readable |
| 3 | | No elements lost against background |

---

## E2E Test Mapping (future Playwright)

| TC ID | Playwright test name |
|-------|---------------------|
| TC-1 | `login-dev-redirect.spec.ts: dev login happy path` |
| TC-2 | `login-prod-submit.spec.ts: prod email sent shows success` |
| TC-4 | `login-validation.spec.ts: empty email rejected` |
| TC-5 | `login-validation.spec.ts: invalid email format rejected` |
| TC-7 | `login-loading.spec.ts: button disabled during submission` |
| TC-9 | `login-errors.spec.ts: network error shows message` |
| TC-13 | `login-security.spec.ts: XSS in email input` |
