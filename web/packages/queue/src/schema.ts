import { isoTimestamp } from "@oliumbi/database/columns";
import { sql } from "drizzle-orm";
import { pgSchema, text, uuid } from "drizzle-orm/pg-core";

// Flyway owns migrations and database constraints. These tables describe query types.
const queue = pgSchema("queue");

export const message = queue.table("message", {
	id: uuid("id").primaryKey().defaultRandom(),
	site: text("site").notNull(),
	type: text("type").notNull(),
	mailbox: text("mailbox").notNull().default("default"),
	correlationId: uuid("correlation_id"),
	sender: text("sender").notNull(),
	recipient: text("recipient").notNull(),
	replyTo: text("reply_to"),
	subject: text("subject").notNull(),
	text: text("text").notNull(),
	html: text("html"),
	listUnsubscribe: text("list_unsubscribe"),
	createdAt: isoTimestamp("created_at").notNull().default(sql`now()`),
	updatedAt: isoTimestamp("updated_at").notNull().default(sql`now()`),
});
