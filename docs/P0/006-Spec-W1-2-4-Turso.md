# Spec: Task W1-2#4 - Set up Turso, create `.env.local` (renamed to 006-Spec-W1-2-4-Turso.md)

**Phase:** 1 (Foundation, W1-2)
**Plan reference:** Master Plan Sec 2, task 3
**Date:** 2026-12-04
**Status:** done (committed 7982064a)

---

## What this change brings

- SQLite-compatible database connected for session persistence, user auth, and progress tracking
- Local dev uses file-based LibSQL (no external server needed, matches Master Plan decision #19)
- Environment variable scaffold for all W1-2 secrets
- Remote Turso URL placeholder in `.env.local/example` (no real connection yet)

---

## What it should do

- [x] Install `@libsql/client` package (Turso's official TypeScript client, ~10KB gzipped)
- [x] Create `.env/local` with local database URL: `libsql://file:./dev.db`
- [x] Create `.env.local.example` with placeholder values for all W1-2 environment variables (no real secrets)
- [x] Remote Turso URL in `.env.local.example` is a placeholder: `libsql://your-instance.turso.db` (commented, not active)
- [x] Confirm `drizzle-kit` is available for schema push in later tasks (install as dev dependency if not present)
- [x] Verify `bun run build` succeeds with local file database URL
- [x] Confirm `.gitignore` excludes `.env/local` but includes `.env/local.example`

---

## Files to create/modify

- [x] `.env/local` - local environment variables (DATABASE_URL, feature flags, placeholder secrets)
- [x] `.env/local.example` - template with placeholder values for all W1-2 env vars (no secrets, Turso URL commented out)
- [x] `bun.lock` - updated with `@libsql/client` and `drizzle-kit` dev dependency
- [x] `.gitignore` - cleaned up redundant `.env.local` line (line 12 `.env*.local` already covers)

---

## Input/Output contract

- Input: environment variable definitions from Master Plan Section 3
- Output: `.env/local` with working local DB URL, `.env/local.example` as deployable template

---

## Verification

- [x] `cat .env/local` shows `DATABASE_URL=libsql://file:./dev.db` — PASS
- [x] `cat .env/local.example` shows all W1-2 env vars with placeholder values (no real secrets) — PASS
- [x] Remote Turso URL is commented out in `.env/local.example` — PASS
- [x] `.gitignore` includes `.env*.local` (line 12), `.env.local.example` NOT ignored — PASS
- [x] `bun run build` succeeds with zero errors — PASS (14 env vars loaded from .env.local)
- [x] `bun run lint` passes with zero warnings — PASS

---

## NOT included

- [x] Drizzle schema definition (task 4)
- [x] Remote Turso database creation or real connection string (placeholder only in `.env.local.example`)
- [x] Drizzle ORM installation or configuration (task 4)
- [x] Any database queries or schema push
