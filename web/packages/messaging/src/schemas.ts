import { z } from "zod";

export const messageSchema = z.object({
	id: z.uuid(),
	queueId: z.uuid(),
	site: z.string(),
	type: z.string(),
	mailbox: z.string(),
	correlationId: z.uuid().nullable(),
	sender: z.string(),
	recipient: z.string(),
	replyTo: z.string().nullable(),
	subject: z.string(),
	status: z.string(),
	attemptCount: z.number(),
	availableAt: z.string().nullable(),
	lockedAt: z.string().nullable(),
	requestedAt: z.string(),
	finishedAt: z.string().nullable(),
	createdAt: z.string(),
	updatedAt: z.string(),
});
export const messageSummarySchema = z.object({
	pending: z.number(),
	processing: z.number(),
	sent: z.number(),
	failed: z.number(),
});

export const attemptSchema = z.object({
	attemptNumber: z.number().int().positive(),
	outcome: z.string().nullable(),
	detail: z.object({ code: z.string(), message: z.string() }).nullable(),
	startedAt: z.string(),
	finishedAt: z.string().nullable(),
	createdAt: z.string(),
	updatedAt: z.string(),
});
