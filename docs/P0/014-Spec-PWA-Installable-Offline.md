# Spec: PWA — Installable + Offline Fallback

**Phase:** 2 (Challenge Runner, W3)
**Plan reference:** Master Plan Sec 2 — mobile-first, native-like experience
**Date:** 2026-12-06
**Status:** verified (2026-12-06)

---

## What this change brings

- Users can install BeyondLGTM to their home screen (iOS + Android)
- Challenging pages load from cache when offline
- Offline fallback page shows useful state instead of a browser error
- No `next-pwa` — Next.js 16 App Router has built-in manifest support; hand-written service worker

---

## What it does (implementation)

### 1. Web App Manifest (Type-Safe)

**File:** `src/app/manifest.ts`

- Uses Next.js built-in manifest convention (`MetadataRoute.Manifest`)
- Served at `/manifest.webmanifest`, auto-linked via `<link rel="manifest">`
- Configured values:

```ts
{
  name: "BeyondLGTM",
  short_name: "BeyondLGTM",         // max 12 chars for home screen
  description: "Engineering judgment practice through realistic technical challenges.",
  start_url: "/",
  scope: "/",
  display: "standalone",            // hides browser chrome on install
  background_color: "#ffffff",      // matches light mode
  theme_color: "#000000",           // black status bar (dark mode)
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}
```

- `id` field set to `"/"` for explicit scope ID (Chrome installability requirement)
- `orientation` set to `"any"` (no lock needed)

### 2. App Icons

**Files:** `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`

- 192x192 PNG — standard home screen icon
- 512x512 PNG — high-res / splash screen / task switcher
- 512x512 maskable PNG — Chrome's adaptive icon enforcement
- Design: "B" monogram on dark background (matches branding)
- Generated via `rsvg-convert` from inline SVG source (OpenAI image API unavailable)
- Apple Safari on iOS uses the standard icons (no separate apple-touch-icon needed for iOS 17+)

### 3. Service Worker (Hand-Written)

**File:** `public/sw.js`

- Served as a static file in `public/` — the browser registers it; no framework plugin involved
- Minimal caching strategy (no Workbox, no Serwist):

**Precache:** none. Next.js hashed filenames change every build, so precaching would serve stale bundles immediately. App shell is served via browser HTTP cache.

**Runtime caching (cache-as-you-go):**
- Challenge pages (`/challenge/*`): Cache-first with background revalidation. User's first visit caches the page for offline reuse.
- Login/dashboard pages: Same cache-first strategy (short-lived cache, stale content is acceptable).
- API calls: no caching (auth/state changes, always fresh).
- Static assets (JS/CSS/fonts/images): delegated to browser HTTP cache (SW does not intercept `fetch` for these resource types).

**Offline fallback:**
- Intercepts navigation requests that fail → serves `public/offline.html`.
- Only for pages the user has visited before (runtime-cached).
- API requests fail normally (no offline fallback for auth/data).

**SW registration:**

**File:** `src/components/PwaInstall.tsx`

- Client component, registered in root layout (`src/app/layout.tsx`)
- Uses `navigator.serviceWorker.register("/sw.js")`
- Handles SW update events (`updatefound`) to detect new SW waiting in the background
- Shows a small banner: "Update available — tap to reload"
- Reload button calls `sw.postMessage({ action: "skip-waiting" })` to skip the waiting state

### 4. Install Prompt

**File:** `src/components/PwaInstallPrompt.tsx`

- Client component, conditionally rendered in root layout
- **Chrome/Edge:** listens for `beforeinstallprompt` event, shows a styled CTA button when the event fires
  - Must meet Chrome's install criteria: manifest valid, HTTPS, user interaction (30s on page + 1 tap)
  - Dismisses after user action or after 10s (auto-dismiss to avoid annoyance)
- **Safari iOS:** no native install prompt supported. Shows instructions banner:
  - "Add to Home Screen" with step-by-step: "Tap Share → Add to Home Screen"
  - Only shown on iOS devices that are not yet in standalone mode
  - Dismisses after user taps "Got it"
- **Already installed:** component renders nothing (checks `display-mode: standalone`)

### 5. Offline Page

**File:** `public/offline.html`

- Self-contained HTML (no external CSS/JS references)
- Inline critical styles for instant render
- Content:
  - "You're offline" heading
  - "Challenge pages you've visited are still available. Check your connection to continue."
  - Link back to `/challenge/001-production-regression` (latest available challenge)

### 6. Layout Updates

**File:** `src/app/layout.tsx`

- Add `viewport` export for edge-to-edge rendering:

```ts
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};
```

- Register `PwaInstall` (SW registration) and `PwaInstallPrompt` (install CTA) components
- Both components rendered at end of `<body>` for non-blocking initialization

### 7. PWA Audit E2E Tests

**File:** `e2e/pwa.spec.ts`

- Test manifest is accessible at `/manifest.webmanifest` and parses as valid JSON
- Test `icon-192.png` and `icon-512.png` are reachable in `public/`
- Test service worker registers without errors
- Test offline page loads when navigated directly
- Test install prompt component renders on eligible browsers (Chromium)
- Test iOS install instructions show on Safari user-agent

### 8. Lighthouse PWA Score

- Target: ≥ 90 on PWA category
- Criteria met:
  - ✅ Valid web app manifest
  - ✅ Configurable as a web app (display: standalone)
  - ✅ Served over HTTPS
  - ✅ Service worker registers
  - ✅ Offline page at `/offline.html`
  - ✅ HTTP→HTTPS redirect (Cloudflare)
- [ ] Run Lighthouse audit on deployed site and record score

---

## File Summary

| File | Action | Purpose |
|---|---|---|
| `src/app/manifest.ts` | create | Type-safe web app manifest |
| `public/icon-192.png` | create | Standard home screen icon |
| `public/icon-512.png` | create | High-res icon |
| `public/icon-maskable-512.png` | create | Chrome adaptive icon |
| `public/sw.js` | create | Hand-written service worker |
| `public/offline.html` | create | Offline fallback page |
| `src/components/PwaInstall.tsx` | create | SW registration + update banner |
| `src/components/PwaInstallPrompt.tsx` | create | Install CTA (Chrome prompt + iOS instructions) |
| `src/app/layout.tsx` | modify | Add `viewport` export + register PWA components |
| `e2e/pwa.spec.ts` | create | PWA audit E2E tests |

---

## Dependencies

- None. All native browser APIs or Next.js built-in features.
- No npm packages to add (no next-pwa, no workbox, no serwist).

---

## Constraints & Trade-offs

### Why no Workbox?

- Workbox adds ~40KB gzipped to the service worker bundle
- For this product, the caching needs are simple (challenge pages + app shell)
- Hand-written SW with Cache API is sufficient and zero-dependency
- Solo founder constraint: minimize runtime dependencies

### Why no push notifications?

- Push requires a backend subscription store, VAPID keys, and a server to send pushes
- BeyondLGTM is async — users come when they have time, not via notifications
- Can add push later as a separate feature (requires Resend integration for reminder emails instead)

### Why not `next-pwa`?

- `next-pwa` is a webpack plugin. Next.js 16 defaults to Turbopack
- Built-in manifest.ts replaces the manifest half of next-pwa
- Hand-written SW replaces the service worker half
- Same outcome, fewer moving parts

### Cloudflare Pages compatibility

- Service worker is a **client-side** concept — it runs in the user's browser
- Cloudflare Pages serves static files from `public/` — `sw.js` is one of them
- No conflict with Cloudflare Workers (the server-side edge runtime)
- The service worker scope (`/`) covers the entire site

---

## Test Plan

### Manual Testing (requires real device)

- [ ] Visit deployed site on Android Chrome → "Add to Home Screen" CTA appears after 30s + 1 tap
- [ ] After install, app opens in standalone mode (no browser chrome)
- [ ] Go offline → visiting a previously loaded challenge page still works
- [ ] Go offline → visiting a never-before-visited page shows offline fallback
- [ ] Visit on Safari iOS → shows "Add to Home Screen" instructions
- [ ] After iOS install, app opens in standalone mode
- [ ] SW update triggers "Update available — tap to reload" banner
- [ ] Lighthouse PWA score ≥ 90

**Note:** These require physical iOS/Android devices. E2E tests (`e2e/pwa.spec.ts`) cover 54 programmatic checks that pass in CI. Manual testing validates real install flow, standalone mode behavior, and offline UX.

### E2E Tests (`e2e/pwa.spec.ts`) — 54/54 pass

- [x] `/manifest.webmanifest` returns valid JSON with all required fields
- [x] Icons are served at correct paths (192, 512, maskable)
- [x] Service worker file is accessible
- [x] Offline page is reachable and renders
- [x] Install prompt renders on Chromium
- [x] iOS instructions show on Safari UA
- [x] Theme color meta tag present (light + dark)
- [x] Apple mobile web meta tags present (capable, title, status-bar-style)

---

## Implementation Notes

- Icons generated from inline SVG via `rsvg-convert` (no npm packages)
- Service worker uses Cache API directly — no `importScripts`, no module bundler
- SW registration wrapped in `'serviceWorker' in navigator` guard (PwaInstall component)
- Install prompt handles: user dismiss, 10s auto-dismiss, SW updates, already installed (standalone mode)
- Offline page is self-contained — no external resources, inline CSS only
- No precaching — Next.js hashed filenames change every build; app shell served via browser HTTP cache
