import {
	AppError,
	idSchema,
	notificationEventSchema,
	notificationEventSite,
	notificationEvents,
	siteIds,
} from "@oliumbi/contracts";
import { accountNotification, notification } from "@oliumbi/notifications";
import { createServerFn } from "@tanstack/react-start";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { canManageSite } from "../model/permissions";
import { database } from "./database.server";
import { identity } from "./identity.server";
import { authenticatedAuthorization } from "./studio-authorization";

const allowedSiteIds = new Set<string>(siteIds);

function visibleSite(rowSite: string, permissions: readonly string[]) {
	return (
		allowedSiteIds.has(rowSite) &&
		canManageSite(permissions, rowSite as (typeof siteIds)[number])
	);
}

// The signed-in account's own inbox, limited to sites it can still manage so
// revoking a role does not leave old submissions readable.
export const listNotifications = createServerFn({ method: "GET" })
	.middleware([authenticatedAuthorization()])
	.handler(async ({ context }) => {
		const rows = await database.db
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
			.where(eq(notification.accountId, context.actor.id))
			.orderBy(desc(notification.createdAt), desc(notification.id))
			.limit(100);
		return rows.filter((row) =>
			visibleSite(row.site, context.actor.permissions),
		);
	});

export const getNotificationSummary = createServerFn({ method: "GET" })
	.middleware([authenticatedAuthorization()])
	.handler(async ({ context }) => {
		const unread = await database.db
			.select({ site: notification.site })
			.from(notification)
			.where(
				and(
					eq(notification.accountId, context.actor.id),
					isNull(notification.readAt),
				),
			);
		return {
			unread: unread.filter((row) =>
				visibleSite(row.site, context.actor.permissions),
			).length,
		};
	});

export const markNotificationRead = createServerFn({ method: "POST" })
	.middleware([authenticatedAuthorization()])
	.validator(idSchema)
	.handler(async ({ data, context }) => {
		await database.db
			.update(notification)
			.set({ readAt: new Date().toISOString() })
			.where(
				and(
					eq(notification.id, data),
					eq(notification.accountId, context.actor.id),
					isNull(notification.readAt),
				),
			);
	});

export const markAllNotificationsRead = createServerFn({ method: "POST" })
	.middleware([authenticatedAuthorization()])
	.handler(async ({ context }) => {
		await database.db
			.update(notification)
			.set({ readAt: new Date().toISOString() })
			.where(
				and(
					eq(notification.accountId, context.actor.id),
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
