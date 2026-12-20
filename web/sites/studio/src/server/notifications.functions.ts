import {
	AppError,
	idSchema,
	notificationEventSchema,
	notificationEventSite,
	notificationEvents,
} from "@oliumbi/contracts";
import { accountNotification, notification } from "@oliumbi/notifications";
import { createServerFn } from "@tanstack/react-start";
import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { canManageSite, visibleSites } from "../model/permissions";
import { database } from "./database.server";
import { identity } from "./identity.server";
import { authenticatedAuthorization } from "./studio-authorization";

// The signed-in account's own inbox, limited to sites it can still manage so
// revoking a role does not leave old submissions readable. The site filter is
// in SQL so hidden rows cannot crowd out visible ones before LIMIT.
export const listNotifications = createServerFn({ method: "GET" })
	.middleware([authenticatedAuthorization()])
	.handler(async ({ context }) => {
		const sites = visibleSites(context.actor.permissions);
		if (sites.length === 0) return [];
		return database.db
			.select({
				id: notification.id,
				site: notification.site,
				event: notification.event,
				entity: notification.entity,
				entityId: notification.entityId,
				title: notification.title,
				body: notification.body,
				createdAt: notification.createdAt,
				readAt: notification.readAt,
			})
			.from(notification)
			.where(
				and(
					eq(notification.accountId, context.actor.id),
					inArray(notification.site, sites),
				),
			)
			.orderBy(desc(notification.createdAt), desc(notification.id))
			.limit(100);
	});

export const getNotificationSummary = createServerFn({ method: "GET" })
	.middleware([authenticatedAuthorization()])
	.handler(async ({ context }) => {
		const sites = visibleSites(context.actor.permissions);
		if (sites.length === 0) return { unread: 0 };
		const [row] = await database.db
			.select({ unread: count() })
			.from(notification)
			.where(
				and(
					eq(notification.accountId, context.actor.id),
					isNull(notification.readAt),
					inArray(notification.site, sites),
				),
			);
		return { unread: row?.unread ?? 0 };
	});

export const markNotificationRead = createServerFn({ method: "POST" })
	.middleware([authenticatedAuthorization()])
	.validator(idSchema)
	.handler(async ({ data, context }) => {
		const sites = visibleSites(context.actor.permissions);
		if (sites.length === 0) return;
		await database.db
			.update(notification)
			.set({ readAt: new Date().toISOString() })
			.where(
				and(
					eq(notification.id, data),
					eq(notification.accountId, context.actor.id),
					inArray(notification.site, sites),
					isNull(notification.readAt),
				),
			);
	});

export const markAllNotificationsRead = createServerFn({ method: "POST" })
	.middleware([authenticatedAuthorization()])
	.handler(async ({ context }) => {
		const sites = visibleSites(context.actor.permissions);
		if (sites.length === 0) return;
		await database.db
			.update(notification)
			.set({ readAt: new Date().toISOString() })
			.where(
				and(
					eq(notification.accountId, context.actor.id),
					inArray(notification.site, sites),
					isNull(notification.readAt),
				),
			);
	});

// Preferences are account data. A user manages their own; an administrator may
// manage any account's notifications from the account workspace.
async function permissionsForAccount(
	actor: { id: string; permissions: string[] },
	accountId: string,
): Promise<string[]> {
	if (accountId === actor.id) return actor.permissions;
	if (!actor.permissions.includes("studio.admin"))
		throw new AppError("forbidden", "Not authorized");
	const detail = await identity.getAccount(accountId);
	return detail.permissions.map((entry) => entry.permission);
}

export const getNotificationPreferences = createServerFn({ method: "GET" })
	.middleware([authenticatedAuthorization()])
	.validator(z.object({ accountId: idSchema }))
	.handler(async ({ data, context }) => {
		const permissions = await permissionsForAccount(
			context.actor,
			data.accountId,
		);
		const events = notificationEvents.filter((event) =>
			canManageSite(permissions, notificationEventSite(event)),
		);
		const rows = events.length
			? await database.db
					.select({
						event: accountNotification.event,
						inApp: accountNotification.inApp,
						email: accountNotification.email,
					})
					.from(accountNotification)
					.where(
						and(
							eq(accountNotification.accountId, data.accountId),
							inArray(accountNotification.event, [...events]),
						),
					)
			: [];
		const byEvent = new Map(rows.map((row) => [row.event, row]));
		return {
			settings: events.map((event) => ({
				event,
				inApp: byEvent.get(event)?.inApp ?? true,
				email: byEvent.get(event)?.email ?? true,
			})),
		};
	});

export const setNotificationPreference = createServerFn({ method: "POST" })
	.middleware([authenticatedAuthorization()])
	.validator(
		z.object({
			accountId: idSchema,
			event: notificationEventSchema,
			inApp: z.boolean(),
			email: z.boolean(),
		}),
	)
	.handler(async ({ data, context }) => {
		const permissions = await permissionsForAccount(
			context.actor,
			data.accountId,
		);
		if (!canManageSite(permissions, notificationEventSite(data.event)))
			throw new AppError("forbidden", "Not authorized");
		const now = new Date().toISOString();
		await database.db
			.insert(accountNotification)
			.values({
				accountId: data.accountId,
				event: data.event,
				inApp: data.inApp,
				email: data.email,
				createdAt: now,
				updatedAt: now,
			})
			.onConflictDoUpdate({
				target: [accountNotification.accountId, accountNotification.event],
				set: {
					inApp: data.inApp,
					email: data.email,
					updatedAt: now,
				},
			});
	});
