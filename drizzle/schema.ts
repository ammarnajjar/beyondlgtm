import { sqliteTable, AnySQLiteColumn, index, foreignKey, text, integer, uniqueIndex, primaryKey } from "drizzle-orm/sqlite-core"
  import { sql } from "drizzle-orm"

export const account = sqliteTable("account", {
	id: text().primaryKey().notNull(),
	accountId: text("account_id").notNull(),
	providerId: text("provider_id").notNull(),
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" } ),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	idToken: text("id_token"),
	accessTokenExpiresAt: integer("access_token_expires_at"),
	refreshTokenExpiresAt: integer("refresh_token_expires_at"),
	scope: text(),
	password: text(),
	createdAt: integer("created_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
	updatedAt: integer("updated_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
},
(table) => [
	index("account_userId_idx").on(table.userId),
]);

export const session = sqliteTable("session", {
	id: text().primaryKey().notNull(),
	expiresAt: integer("expires_at").notNull(),
	token: text().notNull(),
	createdAt: integer("created_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
	updatedAt: integer("updated_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" } ),
},
(table) => [
	index("session_userId_idx").on(table.userId),
	uniqueIndex("session_token_unique").on(table.token),
]);

export const user = sqliteTable("user", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	email: text().notNull(),
	emailVerified: integer("email_verified").default(false).notNull(),
	image: text(),
	createdAt: integer("created_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
	updatedAt: integer("updated_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
},
(table) => [
	uniqueIndex("user_email_unique").on(table.email),
]);

export const verification = sqliteTable("verification", {
	id: text().primaryKey().notNull(),
	identifier: text().notNull(),
	value: text().notNull(),
	expiresAt: integer("expires_at").notNull(),
	createdAt: integer("created_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
	updatedAt: integer("updated_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
},
(table) => [
	index("verification_identifier_idx").on(table.identifier),
]);

export const challenges = sqliteTable("challenges", {
	id: integer().primaryKey({ autoIncrement: true }).notNull(),
	slug: text().notNull(),
	title: text().notNull(),
	category: text().notNull(),
	difficulty: text().notNull(),
	courseId: integer("course_id").notNull().references(() => courses.id),
	levelNumber: integer("level_number").notNull(),
	jsonContent: text("json_content").notNull(),
	createdAt: integer("created_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
},
(table) => [
	uniqueIndex("challenges_slug_unique").on(table.slug),
]);

export const courses = sqliteTable("courses", {
	id: integer().primaryKey({ autoIncrement: true }).notNull(),
	slug: text().notNull(),
	title: text().notNull(),
	description: text(),
	sortOrder: integer("sort_order").notNull(),
	isFree: integer("is_free").default(false).notNull(),
},
(table) => [
	uniqueIndex("courses_slug_unique").on(table.slug),
]);

export const packs = sqliteTable("packs", {
	id: integer().primaryKey({ autoIncrement: true }).notNull(),
	slug: text().notNull(),
	title: text().notNull(),
	price: integer().notNull(),
	stripeMpProductId: text("stripe_mp_product_id"),
	coursesIncluded: text("courses_included"),
	createdAt: integer("created_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
},
(table) => [
	uniqueIndex("packs_slug_unique").on(table.slug),
]);

export const userPacks = sqliteTable("user_packs", {
	id: integer().primaryKey({ autoIncrement: true }).notNull(),
	userId: text("user_id").notNull().references(() => user.id),
	packId: integer("pack_id").notNull().references(() => packs.id),
	purchasedAt: integer("purchased_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
	expiresAt: integer("expires_at"),
	createdAt: integer("created_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
});

export const userProgress = sqliteTable("user_progress", {
	userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" } ),
	challengeId: integer("challenge_id").notNull().references(() => challenges.id, { onDelete: "cascade" } ),
	completed: integer().default(false).notNull(),
	unlocked: integer().default(false).notNull(),
	score: integer(),
	completedAt: integer("completed_at"),
},
(table) => [
	primaryKey({ columns: [table.userId, table.challengeId], name: "user_progress_user_id_challenge_id_pk"})
]);

export const userSessions = sqliteTable("user_sessions", {
	id: integer().primaryKey({ autoIncrement: true }).notNull(),
	userId: text("user_id").notNull().references(() => user.id),
	challengeId: integer("challenge_id").references(() => challenges.id),
	startedAt: integer("started_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
	completedAt: integer("completed_at"),
	totalScore: integer("total_score").default(0).notNull(),
	stepsCompleted: integer("steps_completed").default(0).notNull(),
});

export const userStepResponses = sqliteTable("user_step_responses", {
	id: integer().primaryKey({ autoIncrement: true }).notNull(),
	sessionId: integer("session_id").notNull().references(() => userSessions.id),
	stepNumber: integer("step_number").notNull(),
	choiceId: text("choice_id").notNull(),
	analysisText: text("analysis_text"),
	aiScore: integer("ai_score"),
	aiFeedback: text("ai_feedback"),
	createdAt: integer("created_at").default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`).notNull(),
});

