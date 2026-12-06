import { relations } from "drizzle-orm/relations";
import { user, account, session, courses, challenges, packs, userPacks, userProgress, userSessions, userStepResponses } from "./schema";

export const accountRelations = relations(account, ({one}) => ({
	user: one(user, {
		fields: [account.userId],
		references: [user.id]
	}),
}));

export const userRelations = relations(user, ({many}) => ({
	accounts: many(account),
	sessions: many(session),
	userPacks: many(userPacks),
	userProgresses: many(userProgress),
	userSessions: many(userSessions),
}));

export const sessionRelations = relations(session, ({one}) => ({
	user: one(user, {
		fields: [session.userId],
		references: [user.id]
	}),
}));

export const challengesRelations = relations(challenges, ({one, many}) => ({
	course: one(courses, {
		fields: [challenges.courseId],
		references: [courses.id]
	}),
	userProgresses: many(userProgress),
	userSessions: many(userSessions),
}));

export const coursesRelations = relations(courses, ({many}) => ({
	challenges: many(challenges),
}));

export const userPacksRelations = relations(userPacks, ({one}) => ({
	pack: one(packs, {
		fields: [userPacks.packId],
		references: [packs.id]
	}),
	user: one(user, {
		fields: [userPacks.userId],
		references: [user.id]
	}),
}));

export const packsRelations = relations(packs, ({many}) => ({
	userPacks: many(userPacks),
}));

export const userProgressRelations = relations(userProgress, ({one}) => ({
	challenge: one(challenges, {
		fields: [userProgress.challengeId],
		references: [challenges.id]
	}),
	user: one(user, {
		fields: [userProgress.userId],
		references: [user.id]
	}),
}));

export const userSessionsRelations = relations(userSessions, ({one, many}) => ({
	challenge: one(challenges, {
		fields: [userSessions.challengeId],
		references: [challenges.id]
	}),
	user: one(user, {
		fields: [userSessions.userId],
		references: [user.id]
	}),
	userStepResponses: many(userStepResponses),
}));

export const userStepResponsesRelations = relations(userStepResponses, ({one}) => ({
	userSession: one(userSessions, {
		fields: [userStepResponses.sessionId],
		references: [userSessions.id]
	}),
}));