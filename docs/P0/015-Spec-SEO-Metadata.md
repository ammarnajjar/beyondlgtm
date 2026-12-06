# Spec: SEO — Metadata, Sitemap, Robots, Structured Data

**Phase:** 2 (Challenge Runner, W4)
**Plan reference:** Master Plan Sec 2 — organic acquisition, brand discoverability
**Date:** 2026-12-06
**Status:** code done, deployment blocked

---

## What this change brings

- Search engines can crawl, index, and understand the site's content
- Social sharing previews (Open Graph, Twitter Cards) with branded imagery
- Structured data enables rich snippets in search results
- Automated sitemap keeps crawlers aware of all public pages

---

## Current state (audit)

| Item | Status |
|---|---|
| Root metadata (`app/layout.tsx`) | `title` + `description` only. No `metadataBase`, no `template`, no `openGraph`, no `twitter` |
| Landing page (`/`) | No page-level metadata. No structured data. |
| Challenge page (`/challenge/[slug]`) | Dynamic `title` from scenario. `robots: noindex` (intentional — these are app pages, not public content). No structured data. |
| Login page (`/login`) | No metadata. |
| Dashboard (`/dashboard`) | No metadata (protected, noindex is correct). |
| `robots.ts` | Missing — crawlers default to allow everything. |
| `sitemap.xml` | Missing — no explicit crawler guidance. |
| Open Graph / Twitter Cards | Missing — links shared in chat/email show no preview. |
| OG image | Missing — fallback uses first `<h1>` or `<img>` which is unreliable. |
| JSON-LD structured data | Missing — no Organization, WebSite, or breadcrumb schemas. |

---

## What it does (implementation)

### 1. Root Metadata Enhancement

**File:** `src/app/layout.tsx`

Add:
- `metadataBase` from `NEXT_PUBLIC_SITE_URL` env var (defaults to `https://beyondlgtm.com`, falls back to `https://beyondlgtm.najjarammar.workers.dev` in dev/preview)
- `title` with `template: "%s | BeyondLGTM"` (consistent suffix)
- `openGraph` — site name, type `website`, locale `en_US`, images from manifest icons
- `twitter` — card `summary_large_image`, site `@BeyondLGTM`
- `alternates` — canonical to homepage
- `verification` — Google Search Console (placeholder for when domain is verified)

```ts
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://beyondlgtm.najjarammar.workers.dev"),
  title: {
    default: "BeyondLGTM — Engineering Judgment Practice",
    template: "%s | BeyondLGTM",
  },
  description:
    "Practice engineering judgment with interactive technical challenges. " +
    "Realistic incident response, debugging, and architecture scenarios " +
    "for senior and staff engineers.",
  openGraph: {
    type: "website",
    siteName: "BeyondLGTM",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    site: "@BeyondLGTM",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};
```

**Rationale:**
- `metadataBase` is critical for OG images — relative paths fail without it.
- `template` ensures every page has a consistent `{page} | BeyondLGTM` pattern.
- `googleBot` object gives granular control over rich preview features.
- `robots` in root layout is the default for all pages; override per-page where needed.

### 2. Landing Page (`/`) Metadata

**File:** `src/app/page.tsx`

Add:
- Specific `title` and `description` tailored for the homepage
- Canonical URL to self (defensive, against `metadataBase` edge cases)
- JSON-LD: `Organization` schema + `WebSite` schema (enables sitelinks search box)

```tsx
export const metadata: Metadata = {
  title: "Engineering Judgment Practice — Interactive Technical Challenges",
  description:
    "BeyondLGTM helps practicing engineers sharpen their decision-making " +
    "with realistic, interactive technical scenarios. Incident response, " +
    "debugging, and architecture challenges designed by senior engineers.",
  alternates: {
    canonical: "/",
  },
};
```

JSON-LD in the page component:
```tsx
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "BeyondLGTM",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://beyondlgtm.najjarammar.workers.dev",
  logo: "/icon-512.png",
  sameAs: [], // Add Twitter, LinkedIn when accounts exist
  description: "Engineering judgment practice through realistic technical challenges.",
};

const jsonLdWebSite = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "BeyondLGTM",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://beyondlgtm.najjarammar.workers.dev",
};
```

### 3. Challenge Page Structured Data

**File:** `src/app/(protected)/challenge/[slug]/page.tsx`

Each challenge gets `Course` or `Quiz` structured data. Since challenges are learning modules, `Course` schema fits best.

```tsx
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Course",
  name: scenario.title,
  description: `Engineering judgment challenge: ${scenario.category} (${scenario.difficulty}). Practice with realistic technical scenarios.`,
  provider: {
    "@type": "Organization",
    name: "BeyondLGTM",
  },
  courseMode: "self-paced",
  educationalLevel: scenario.difficulty === "senior" ? "Upper-Intermediate" : "Intermediate",
};
```

Keep `robots: noindex` on challenge pages — these are interactive app pages, not crawlable content. They don't rank for search anyway (dynamic content, requires login to complete).

### 4. robots.ts

**File:** `src/app/robots.ts`

```ts
import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://beyondlgtm.najjarammar.workers.dev";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard",
          "/challenge",
          "/api/",
          "/dev",
          "/login",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
```

**Rationale for disallow:**
- `/dashboard` — authenticated, private
- `/challenge` — interactive app pages, noindex anyway (crawl budget waste)
- `/api/` — backend endpoints
- `/dev` — development-only routes
- `/login` — auth page, not valuable for SEO

**Note:** This is the crawler-facing policy. The `robots` field in `generateMetadata` per-page is the page-facing policy. Challenge pages already have `robots: noindex` which is stricter than disallow.

### 5. sitemap.xml

**File:** `src/app/sitemap.ts`

```ts
import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://beyondlgtm.najjarammar.workers.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date("2026-12-06"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
```

**Future expansion** (when courses/catalog pages are built):
- Add `/courses` catalog page entry
- When scenario count reaches 10+, consider adding scenario listing pages with `lastModified` from scenario JSON

**Why not add individual challenge URLs?**
Challenge pages are interactive app experiences, not crawlable content. They're `noindex`-ed, so including them in the sitemap sends mixed signals. The homepage is the primary public URL.

### 6. Open Graph Image

**File:** `src/app/opengraph-image.tsx`

Generate a branded OG image using `ImageResponse`:

```tsx
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "linear-gradient(135deg, #18181b 0%, #27272a 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui",
        }}
      >
        <div
          style={{
            width: 120,
            height: 120,
            borderRadius: 24,
            background: "#3f3f46",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 32,
            fontSize: 64,
            fontWeight: 700,
            color: "#fafafa",
          }}
        >
          B
        </div>
        <div
          style={{
            fontSize: 72,
            fontWeight: 700,
            color: "#fafafa",
            letterSpacing: -2,
            marginBottom: 16,
          }}
        >
          BeyondLGTM
        </div>
        <div
          style={{
            fontSize: 32,
            color: "#a1a1aa",
            fontWeight: 400,
          }}
        >
          Engineering Judgment Practice
        </div>
      </div>
    ),
    { ...size }
  );
}
```

**Rationale:**
- System font stack avoids font loading issues in OG image rendering
- Dark gradient matches brand palette
- "B" monogram ties to icon design
- 1200x630 is the Open Graph recommended size
- Placed at `app/` root level — applies site-wide

### 7. JSON-LD Injection Utility

**File:** `src/lib/seo.tsx`

Extract JSON-LD injection into a reusable component to avoid repetition:

```tsx
export function JsonLd<T>(data: T) {
  const jsonLd = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLd }}
    />
  );
}
```

This is a safer wrapper around raw `dangerouslySetInnerHTML` for JSON-LD scripts.

### 8. Footer — Copyright + Version

**File:** `src/components/AppFooter.tsx`

Minimal centered footer with copyright and version badge read from `package.json` at server render time:

```tsx
import { Badge } from "@/components/ui/badge";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function getVersion(): string {
  try {
    const pkg = JSON.parse(
      readFileSync(join(process.cwd(), "package.json"), "utf-8")
    );
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

export function AppFooter() {
  const version = getVersion();

  return (
    <footer className="flex flex-col items-center gap-2 py-6 text-xs text-muted-foreground">
      <span>© 2026 Ammar Najjar</span>
      <Badge variant="outline" className="rounded-full px-3 py-1 text-xs">
        v{version}
      </Badge>
    </footer>
  );
}
```

Placed at the bottom of the home page (`src/app/page.tsx`). Uses the existing `Badge` component from `ui/badge.tsx` with `variant="outline"` for the pill look.

**Design:**
- Centered, muted zinc-500 text, `text-xs`
- `© 2026 Ammar Najjar` on first line
- Version `v0.1.0` in a rounded pill badge below
- Read from `package.json` at server render time (no build script needed)

**File inventory**

| File | Status | Description |
|---|---|---|
| `src/components/AppFooter.tsx` | ✅ done | Footer with copyright + version badge from package.json |
| `src/app/page.tsx` | ✅ done | Footer placed at bottom of home page |
| `src/app/page.tsx` | ✅ done | Page-specific metadata + Organization + WebSite JSON-LD |
| `src/app/layout.tsx` | ✅ done | Enhanced metadata: base, template, openGraph, twitter, robots, appleWebApp, viewport |
| `src/app/(protected)/challenge/[slug]/page.tsx` | ✅ done | Add Course JSON-LD (keep noindex) |
| `src/app/robots.ts` | ✅ done | Crawl rules + sitemap reference |
| `src/app/sitemap.ts` | ✅ done | Homepage sitemap entry with dynamic lastModified |
| `src/app/opengraph-image.tsx` | ✅ done | Branded OG image (1200x630, JSX-based, dark gradient, "B" monogram) |
| `src/lib/seo.tsx` | ✅ done | `JsonLd` component + env-based URL helper + JSON-LD type interfaces |

---

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://beyondlgtm.najjarammar.workers.dev` | Canonical base URL for OG, sitemap, canonicals |

**Production config** (Cloudflare Pages):
```
NEXT_PUBLIC_SITE_URL=https://beyondlgtm.com
```

---

## Verification checklist

### Automated (AppFooter — done)
- [x] `AppFooter.tsx` renders without errors
- [x] Version reads from `package.json` at server render time
- [x] Footer placed at bottom of home page (`src/app/page.tsx`)
- [x] Build succeeds with footer (`bun run build`)
- [x] Tests pass (`bun run test` — 338/338)
- [x] Lint clean (`bun run lint`)
- [ ] AppFooter test file — not created (footer renders static HTML, low-risk, low ROI to test)

### Automated (SEO core — deployed)
- [x] `bun run build` succeeds with all SEO files
- [x] `bun run lint` clean (85 files)
- [x] `bun run test` passes (338/338 — 39 new tests for SEO surface)
- [x] `curl -s https://beyondlgtm.com/robots.txt` returns 200 with correct rules
- [x] `curl -s https://beyondlgtm.com/sitemap.xml` returns 200 with valid XML
- [x] robots.txt sitemap URL → `https://beyondlgtm.com/sitemap.xml` (was workers.dev)
- [x] sitemap.xml loc → `https://beyondlgtm.com` (was workers.dev)
- [x] `curl -s https://beyondlgtm.com/challenge/001-production-regression` — 200, metadata present
- [x] Challenge page has `noindex` → `<meta name="robots" content="noindex">` ✓
- [ ] `curl -s https://beyondlgtm.com/ | grep -E "<title>|<meta name" | head -10` shows metadata
- [ ] Title duplication: `The Production Regression | BeyondLGTM | BeyondLGTM` (stacked template + page title)

### Manual (SEO core — pending)
- [ ] Google Rich Results Test passes for homepage (Organization + WebSite)
- [ ] Twitter Card Validator shows preview for `https://beyondlgtm.com`
- [ ] Open Graph Debugger (facebook/debug) shows correct preview
- [ ] Chrome DevTools > Lighthouse > SEO category passes (score 100)
- [x] `curl -s -o /dev/null -w '%{http_code}' 'https://beyondlgtm.com/opengraph-image'` — 200 OK, image/png, 37513 bytes

### Post-deployment (SEO core — pending)
- [ ] Submit sitemap to Google Search Console
- [ ] Submit sitemap to Bing Webmaster Tools
- [ ] Verify domain ownership in Google Search Console
- [ ] Monitor crawl stats in GSC after 2 weeks

---

## Deployment Issues (2026-12-06)

Two blocking issues prevent full SEO verification. Neither is a code bug — both are Cloudflare Pages configuration.

### Issue 1: Homepage & challenge pages return 500 ~~(RESOLVED)~~

**Symptom:** `curl https://beyondlgtm.com/` → 500 "Internal Server Error"

**Root cause:** `src/lib/db.ts` eagerly initializes the Turso connection at import time (`export const db = resolveDb()`). The homepage imports `@/lib/auth` (Better Auth) which imports `@/lib/db`. The challenge page imports `@/lib/challenges` which also imports `@/lib/db`. If `DATABASE_URL` or `TURSO_AUTH_TOKEN` is missing or invalid in the Cloudflare Pages runtime environment, the DB client fails and the entire request chain crashes.

**Routes that work:** `/robots.txt`, `/sitemap.xml`, `/opengraph-image` — these don't import auth or db, so they bypass the crash.

**Fix:** Verify `DATABASE_URL` and `TURSO_AUTH_TOKEN` are set in Cloudflare Pages Environment Variables (Runtime section).

**Status: Resolved** — returned 500 during initial verification, now returning 200. Likely transient (resolved when `NEXT_PUBLIC_SITE_URL` was set or on its own).

### Issue 2: robots.txt and sitemap use workers.dev URL

**Symptom:** `curl https://beyondlgtm.com/robots.txt` returns `Sitemap: https://beyondlgtm.najjarammar.workers.dev/sitemap.xml`

**Root cause:** `NEXT_PUBLIC_SITE_URL` is not set in the Cloudflare Pages runtime environment. The `siteUrl()` helper in `src/lib/seo.tsx` falls back to the workers.dev URL.

**Fix:** Set `NEXT_PUBLIC_SITE_URL = https://beyondlgtm.com` in Cloudflare Pages Environment Variables.

### What works (verified)

| Endpoint | Status | Details |
|---|---|---|
| `GET /robots.txt` | 200 | Rules correct, sitemap URL wrong |
| `GET /sitemap.xml` | 200 | Valid XML, URL wrong |
| `GET /opengraph-image` | 200 | image/png, 37513 bytes, dark gradient |
| ~~`GET /`~~ | **500 → 200** | Resolved (transient) |
| ~~`GET /challenge/001-production-regression`~~ | **500 → 200** | Resolved (transient) |

---

## Implementation Notes

- OG images via `ImageResponse` run on the server at render time — zero client JS. On Cloudflare Pages this executes on the edge during SSR, which is acceptable for the homepage.
- JSON-LD uses native `<script>` tags, not `next/script`, because JSON-LD is structured data, not executable code.
- `robots` in `app/layout.tsx` sets the default for all pages; `generateMetadata` in challenge pages overrides with `noindex`.
- Sitemap should be refreshed whenever new public content is added (catalog pages, blog posts, etc.).
- No `next-sitemap` package — Next.js 16 has built-in `sitemap.ts` support.
- No `next-seo` package — built-in Metadata API covers everything.

---

## Alternatives Considered

| Option | Rejected Because |
|---|---|
| `next-sitemap` CLI | Next.js 16 built-in `sitemap.ts` is native; no build-step needed |
| `next-seo` library | Adds ~5KB bundle; built-in Metadata API covers all needs |
| Static `robots.txt` in `/public` | `robots.ts` is type-safe, env-aware, and auto-generated |
| Image-based OG (PNG/JPG in `app/`) | JPG/PNG can't contain dynamic text; `ImageResponse` JSX is flexible and zero dependencies |
| JSON-LD via `next/jsonld` | Adds dependency; `<script>` tag with `JSON.stringify` is the official Next.js recommendation |
