import { sqliteTable, integer, text, primaryKey } from "drizzle-orm/sqlite-core";

// ── Identity ──────────────────────────────────────────────────────────

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  createdAt: text("created_at").notNull(),
  isMarketingConsent: integer("is_marketing_consent", { mode: "boolean" }),
});

// ── Content ───────────────────────────────────────────────────────────

export const courses = sqliteTable("courses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  sortOrder: integer("sort_order").notNull(),
  isFree: integer("is_free", { mode: "boolean" }).notNull().default(false),
});

export const challenges = sqliteTable("challenges", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  difficulty: text("difficulty").notNull(),
  courseId: integer("course_id")
    .notNull()
    .references(() => courses.id),
  levelNumber: integer("level_number").notNull(),
  jsonContent: text("json_content").notNull(),
  createdAt: text("created_at").notNull(),
});

// ── Session ───────────────────────────────────────────────────────────

export const userSessions = sqliteTable("user_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  challengeId: integer("challenge_id").references(() => challenges.id),
  startedAt: text("started_at").notNull(),
  completedAt: text("completed_at"),
  totalScore: integer("total_score").notNull().default(0),
  stepsCompleted: integer("steps_completed").notNull().default(0),
});

export const userStepResponses = sqliteTable("user_step_responses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id")
    .notNull()
    .references(() => userSessions.id),
  stepNumber: integer("step_number").notNull(),
  choiceId: text("choice_id").notNull(),
  analysisText: text("analysis_text"),
  aiScore: integer("ai_score"),
  aiFeedback: text("ai_feedback"),
  createdAt: text("created_at").notNull(),
});

// ── Commerce ──────────────────────────────────────────────────────────

export const packs = sqliteTable("packs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  price: integer("price").notNull(),
  stripeMpProductId: text("stripe_mp_product_id"),
  coursesIncluded: text("courses_included"),
  createdAt: text("created_at").notNull(),
});

export const userPacks = sqliteTable("user_packs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  packId: integer("pack_id")
    .notNull()
    .references(() => packs.id),
  purchasedAt: text("purchased_at").notNull(),
  expiresAt: text("expires_at"),
  createdAt: text("created_at").notNull(),
});

// ── Progress ──────────────────────────────────────────────────────────

export const userProgress = sqliteTable(
  "user_progress",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    challengeId: integer("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    completed: integer("completed", { mode: "boolean" }).notNull().default(false),
    unlocked: integer("unlocked", { mode: "boolean" }).notNull().default(false),
    score: integer("score"),
    completedAt: text("completed_at"),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.challengeId] }),
  }),
);
