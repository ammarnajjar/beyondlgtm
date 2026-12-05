# Spec: Task W1-2#4 - Define Drizzle schema (all 8 tables), run `drizzle-kit push` (renamed to 007-Spec-W1-2--5-Schema.md)

**Phase:** 1 (Foundation, W1-2)
**Plan reference:** Master Plan Sec 2, task 4
**Date:** 2026-12-04
**Status:** completed

---

## What this change brings

- Type-safe database schema defined in TypeScript (Drizzle ORM)
- All 8 tables defined with correct column types and constraints
- `drizzle-kit push` ready to apply schema to local file database (Turso remote later)
- Additive-only policy enforced: no NOT NULL columns added without default, no drops
- Changed: removed `email_list` table, added `is_marketing_consent` boolean to `users` table (no orphan FK-less table)

## What it should do

- Install `drizzle-orm` package (7KB bundle for edge, native Better Auth adapter)
- Create `src/drizzle/schema.ts` with all 8 tables:
  1. **users** - id (PK autoincrement), email (unique, not null), created_at (datetime), is_marketing_consent (boolean, nullable, default NULL)
  2. **user_sessions** - id (PK autoincrement), user_id (FK users), challenge_id (FK challenges), started_at, completed_at (nullable), total_score (integer), steps_completed (default 0)
  3. **user_step_responses** - id (PK autoincrement), session_id (FK user_sessions), step_number (integer, not null), choice_id (text, not null), analysis_text (text, nullable), ai_score (integer, nullable), ai_feedback (text, nullable), created_at
  4. **courses** - id (PK autoincrement), slug (unique, not null), title (not null), description (text, nullable), sort_order (integer, not null), is_free (boolean, default 0)
  5. **challenges** - id (PK autoincrement), slug (unique, not null), title (not null), category (text, not null), difficulty (text, not null), course_id (FK courses), level_number (integer, not null), json_content (text, not null), created_at
  6. **packs** - id (PK autoincrement), slug (unique, not null), title (not null), price (integer, not null), stripe_mp_product_id (text, nullable), courses_included (text, nullable - JSON string), created_at
  7. **user_packs** - id (PK autoincrement), user_id (FK users), pack_id (FK packs), purchased_at (datetime), expires_at (datetime, nullable), created_at
  8. **user_progress** - user_id (FK users), challenge_id (FK challenges), completed (boolean, default 0), unlocked (boolean, default 0), score (integer, nullable), completed_at (datetime, nullable) — composite PK (user_id, challenge_id)
  - Removed: `email_list` — no FK, no operational value, duplicate of users.email
- Create `drizzle.config.ts` pointing to `DATABASE_URL` from `.env/local`
- Verify `drizzle-kit push` applies schema to local file database successfully
- Verify `bun run build` succeeds (no Drizzle usage yet, but package is installed)

---

## Files to create/modify

- `src/drizzle/schema.ts` - all 8 tables with Drizzle table definitions
- `drizzle.config.ts` - Drizzle Kit configuration (db path from env, schema path)
- `bun.lock` - updated with `drizzle-orm` dependency
- `package.json` - add `drizzle-orm` to dependencies

---

## Input/Output contract

- Input: `DATABASE_URL` from `.env.local` (`libsql://file:./dev.db`)
- Output: `dev.db` file created by `drizzle-kit push` with all 8 tables, `src/drizzle/schema.ts` as source of truth

---

## Verification

- [x] `cat src/drizzle/schema.ts` shows all 8 tables with correct column types
- [x] `cat drizzle.config.ts` — sqlite dialect, local `./dev.db` path
- [x] `bunx drizzle-kit push` applies all tables without errors
- [x] `dev.db` file created in project root
- [x] `bun run build` succeeds with zero errors
- [x] `users` table has `is_marketing_consent` column (integer boolean mode, nullable, no default)
- [x] No `email_list` table present

---

## NOT included

- [ ] Better Auth configuration (task 5)
- [ ] Database helper/query functions (created in later tasks: `src/lib/db.ts`)
- [ ] Seed data insertion (task 17)
- [ ] Remote Turso database creation
- [ ] Drizzle migrations (we use `push`, no migration files)
