import {
	type NotificationEvent,
	notificationEventSite,
	type SiteId,
} from "@oliumbi/contracts";
import type { Transaction } from "@oliumbi/database";
import { createQueueClient, type QueuedEmail } from "@oliumbi/queue";
import { eq } from "drizzle-orm";
import {
	accountNotification,
	notification,
	notificationRecipient,
} from "./schema";

export * from "./schema";

export interface NotificationRecipient {
	accountId: string;
	name: string;
	email: string;
	inApp: boolean;
	sendEmail: boolean;
}

export interface NotificationContent {
	event: NotificationEvent;
	site: SiteId;
	/** Record kind the notification is about, e.g. "inquiry". */
	entity: string;
	/** The created row id, so the Studio inbox can open the record. */
	entityId: string | null;
	title: string;
	body: string;
}

export interface NotificationPreference {
	accountId: string;
	event: NotificationEvent;
	inApp: boolean;
	email: boolean;
}

/*
 * Resolves every enabled account with access to the event's site and their
 * channel preferences. Absent preference rows default to both channels on:
 * a new editor receives unread inbox rows and mail until they opt out, so a
 * submission is never silently dropped because someone forgot a setting.
 */
export async function resolveNotificationRecipients(
	transaction: Transaction,
	event: NotificationEvent,
): Promise<NotificationRecipient[]> {
	const site = notificationEventSite(event);
	const accounts = await transaction
		.select({
			accountId: notificationRecipient.accountId,
			name: notificationRecipient.name,
			email: notificationRecipient.email,
		})
		.from(notificationRecipient)
		.where(eq(notificationRecipient.site, site));
	if (accounts.length === 0) return [];
	const preferences = await transaction
		.select()
		.from(accountNotification)
		.where(eq(accountNotification.event, event));
	const byAccount = new Map(
		preferences.map((preference) => [preference.accountId, preference]),
	);
	return accounts.map((account) => {
		const preference = byAccount.get(account.accountId);
		return {
			...account,
			inApp: preference?.inApp ?? true,
			sendEmail: preference?.email ?? true,
		};
	});
}

/*
 * One call from the site service's own transaction: for each eligible
 * recipient whose channel is enabled, either insert an inbox row or queue an
 * email built from the site's template. Both commit or roll back with the
 * submission that raised them.
 */
export async function dispatchNotification(
	transaction: Transaction,
	content: NotificationContent,
	buildEmail: (recipient: NotificationRecipient) => QueuedEmail,
): Promise<void> {
	const recipients = await resolveNotificationRecipients(
		transaction,
		content.event,
	);
	if (recipients.length === 0) return;
	const queue = createQueueClient(transaction);
	const now = new Date().toISOString();
	for (const recipient of recipients) {
		if (recipient.inApp) {
			await transaction.insert(notification).values({
				accountId: recipient.accountId,
				site: content.site,
				event: content.event,
				entity: content.entity,
				entityId: content.entityId,
				title: content.title,
				body: content.body,
				createdAt: now,
			});
		}
		if (recipient.sendEmail) await queue.enqueue(buildEmail(recipient));
	}
}
