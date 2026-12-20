import { isoTimestamp } from "@oliumbi/database/columns";
import { sql } from "drizzle-orm";
import { boolean, pgSchema, text, uuid } from "drizzle-orm/pg-core";

// Flyway V013 owns these tables/views, their row-level security policies and
// grants. Declarations exist for query types; a missing preference row means
// both channels are enabled.
const studio = pgSchema("studio");

export const notificationRecipient = studio.table("notification_recipient", {
	accountId: uuid("account_id").notNull(),
	name: text("name").notNull(),
	email: text("email").notNull(),
	site: text("site").notNull(),
});

export const accountNotification = studio.table("account_notification", {
	accountId: uuid("account_id").notNull(),
	event: text("event").notNull(),
	inApp: boolean("in_app").notNull().default(true),
	email: boolean("email").notNull().default(true),
	createdAt: isoTimestamp("created_at").notNull().default(sql`now()`),
	updatedAt: isoTimestamp("updated_at").notNull().default(sql`now()`),
});

export const notification = studio.table("notification", {
	id: uuid("id").primaryKey().defaultRandom(),
	accountId: uuid("account_id").notNull(),
	site: text("site").notNull(),
	event: text("event").notNull(),
	entity: text("entity").notNull(),
	entityId: uuid("entity_id"),
	title: text("title").notNull(),
	body: text("body").notNull(),
	createdAt: isoTimestamp("created_at").notNull().default(sql`now()`),
	readAt: isoTimestamp("read_at"),
});
