import assert from "node:assert/strict";
import test, { after } from "node:test";
import { and, eq, inArray, sql } from "drizzle-orm";
import {
	accountNotification,
	dispatchNotification,
	notification,
	notificationRecipient,
	resolveNotificationRecipients,
} from "../../packages/notifications/src";
import { message as queuedMessage } from "../../packages/queue/src/schema";
import {
	adminDatabase,
	asRole,
	databaseEnabled,
	rolledBack,
	sqlErrorOf,
} from "../support/database";
import { id, seedAccount } from "../support/fixtures";

/*
 * Account-based notifications against real PostgreSQL: the recipient view
 * expands studio.admin per site, site roles only their site, disabled accounts
 * never receive anything, and missing preference rows default to both channels
 * while explicit rows can mute one or both. Each case runs in a rolled-back
 * transaction, so accounts seeded here never leak into other suites.
 */

const skip = !databaseEnabled;
const admin = databaseEnabled ? adminDatabase() : null;
after(async () => {
	await admin?.close();
});

test("recipients are enabled accounts with admin or site access, once each", {
	skip,
}, async () => {
	assert.ok(admin);
	await rolledBack(admin, async (transaction) => {
		const siteEditor = await seedAccount(transaction, {
			permissions: ["zelglihof.manage"],
		});
		const adminEditor = await seedAccount(transaction, {
			permissions: ["studio.admin", "zelglihof.manage"],
		});
		const otherSite = await seedAccount(transaction, {
			permissions: ["unclet.manage"],
		});
		const disabledAdmin = await seedAccount(transaction, {
			permissions: ["studio.admin"],
			enabled: false,
		});
		const noRole = await seedAccount(transaction, { permissions: [] });

		const recipients = await resolveNotificationRecipients(
			transaction,
			"zelglihof.inquiry",
		);
		const seeded = new Set(
			[siteEditor, adminEditor, otherSite, disabledAdmin, noRole].map(
				(account) => account.accountId,
			),
		);
		const ours = recipients.filter((recipient) =>
			seeded.has(recipient.accountId),
		);
		assert.deepEqual(
			ours.map((recipient) => recipient.accountId).sort(),
			[siteEditor.accountId, adminEditor.accountId].sort(),
		);
		// studio.admin plus the site role is still one row, not two emails.
		assert.equal(
			recipients.filter(
				(recipient) => recipient.accountId === adminEditor.accountId,
			).length,
			1,
		);
	});
});

test("missing preference rows default to both channels; rows override each channel", {
	skip,
}, async () => {
	assert.ok(admin);
	await rolledBack(admin, async (transaction) => {
		const emailOnly = await seedAccount(transaction, {
			permissions: ["zelglihof.manage"],
		});
		const inboxOnly = await seedAccount(transaction, {
			permissions: ["zelglihof.manage"],
		});
		const muted = await seedAccount(transaction, {
			permissions: ["zelglihof.manage"],
		});
		const defaults = await seedAccount(transaction, {
			permissions: ["zelglihof.manage"],
		});
		const now = new Date().toISOString();
		await transaction.insert(accountNotification).values([
			{
				accountId: emailOnly.accountId,
				event: "zelglihof.inquiry",
				inApp: false,
				email: true,
				createdAt: now,
				updatedAt: now,
			},
			{
				accountId: inboxOnly.accountId,
				event: "zelglihof.inquiry",
				inApp: true,
				email: false,
				createdAt: now,
				updatedAt: now,
			},
			{
				accountId: muted.accountId,
				event: "zelglihof.inquiry",
				inApp: false,
				email: false,
				createdAt: now,
				updatedAt: now,
			},
		]);

		const recipients = await resolveNotificationRecipients(
			transaction,
			"zelglihof.inquiry",
		);
		const byId = new Map(
			recipients.map((recipient) => [recipient.accountId, recipient]),
		);
		assert.deepEqual(byId.get(emailOnly.accountId), {
			accountId: emailOnly.accountId,
			name: emailOnly.name,
			email: emailOnly.email,
			inApp: false,
			sendEmail: true,
		});
		assert.equal(byId.get(inboxOnly.accountId)?.inApp, true);
		assert.equal(byId.get(inboxOnly.accountId)?.sendEmail, false);
		assert.equal(byId.get(muted.accountId)?.inApp, false);
		assert.equal(byId.get(muted.accountId)?.sendEmail, false);
		assert.equal(byId.get(defaults.accountId)?.inApp, true);
		assert.equal(byId.get(defaults.accountId)?.sendEmail, true);

		// A preference is scoped to one event; another event stays on by default.
		const otherEvent = await resolveNotificationRecipients(
			transaction,
			"zelglihof.reservation",
		);
		const otherMuted = otherEvent.find(
			(recipient) => recipient.accountId === muted.accountId,
		);
		assert.equal(otherMuted?.inApp, true);
		assert.equal(otherMuted?.sendEmail, true);
	});
});

test("dispatch writes inbox rows and queues mail per recipient channel", {
	skip,
}, async () => {
	assert.ok(admin);
	await rolledBack(admin, async (transaction) => {
		const both = await seedAccount(transaction, {
			permissions: ["unclet.manage"],
		});
		const emailOnly = await seedAccount(transaction, {
			permissions: ["unclet.manage"],
		});
		const inboxOnly = await seedAccount(transaction, {
			permissions: ["unclet.manage"],
		});
		const muted = await seedAccount(transaction, {
			permissions: ["unclet.manage"],
		});
		const now = new Date().toISOString();
		await transaction.insert(accountNotification).values([
			{
				accountId: emailOnly.accountId,
				event: "unclet.inquiry",
				inApp: false,
				email: true,
				createdAt: now,
				updatedAt: now,
			},
			{
				accountId: inboxOnly.accountId,
				event: "unclet.inquiry",
				inApp: true,
				email: false,
				createdAt: now,
				updatedAt: now,
			},
			{
				accountId: muted.accountId,
				event: "unclet.inquiry",
				inApp: false,
				email: false,
				createdAt: now,
				updatedAt: now,
			},
		]);
		const entityId = id();
		const emailed: string[] = [];
		await dispatchNotification(
			transaction,
			{
				event: "unclet.inquiry",
				site: "unclet",
				entity: "inquiry",
				entityId,
				title: "Neue Anfrage von Test",
				body: "test@example.com · 12 Gäste",
			},
			(recipient) => {
				emailed.push(recipient.accountId);
				return {
					id: id(),
					site: "unclet",
					sender: "root@oliumbi.ch",
					recipient: recipient.email,
					replyTo: null,
					subject: "Neue Anfrage",
					text: "Details",
					html: "<p>Details</p>",
					listUnsubscribe: null,
					mailbox: "default",
					correlationId: null,
				};
			},
		);

		const seededIds = [
			both.accountId,
			emailOnly.accountId,
			inboxOnly.accountId,
			muted.accountId,
		];
		assert.deepEqual(
			emailed.filter((id) => seededIds.includes(id)).sort(),
			[both.accountId, emailOnly.accountId].sort(),
		);
		const rows = await transaction
			.select()
			.from(notification)
			.where(
				inArray(notification.accountId, [
					both.accountId,
					emailOnly.accountId,
					inboxOnly.accountId,
					muted.accountId,
				]),
			);
		assert.deepEqual(
			rows.map((row) => row.accountId).sort(),
			[both.accountId, inboxOnly.accountId].sort(),
		);
		for (const row of rows) {
			assert.equal(row.event, "unclet.inquiry");
			assert.equal(row.site, "unclet");
			assert.equal(row.entity, "inquiry");
			assert.equal(row.entityId, entityId);
			assert.equal(row.title, "Neue Anfrage von Test");
			assert.equal(row.readAt, null);
		}
		// The local development database may hold other accounts that also
		// receive unclet.inquiry mail; scope the assertion to the seeded four.
		const seededEmails = [
			both.email,
			emailOnly.email,
			inboxOnly.email,
			muted.email,
		];
		const queued = await transaction
			.select({ recipient: queuedMessage.recipient })
			.from(queuedMessage)
			.where(
				and(
					eq(queuedMessage.subject, "Neue Anfrage"),
					inArray(queuedMessage.recipient, seededEmails),
				),
			);
		assert.deepEqual(
			queued.map((row) => row.recipient).sort(),
			[both.email, emailOnly.email].sort(),
		);
	});
});

test("site roles may resolve, write inbox rows and queue through production grants", {
	skip,
}, async () => {
	assert.ok(admin);
	await rolledBack(admin, async (transaction) => {
		const team = await seedAccount(transaction, {
			permissions: ["zelglihof.manage"],
		});
		await asRole(transaction, "zelglihof", async () => {
			const recipients = await resolveNotificationRecipients(
				transaction,
				"zelglihof.reservation",
			);
			assert.ok(
				recipients.some((recipient) => recipient.accountId === team.accountId),
			);
			await dispatchNotification(
				transaction,
				{
					event: "zelglihof.reservation",
					site: "zelglihof",
					entity: "product-reservation",
					entityId: id(),
					title: "Neue Reservation",
					body: "Test",
				},
				(recipient) => ({
					id: id(),
					site: "zelglihof",
					sender: "root@oliumbi.ch",
					recipient: recipient.email,
					replyTo: null,
					subject: "Neue Reservation",
					text: "Details",
					html: "<p>Details</p>",
					listUnsubscribe: null,
					mailbox: "default",
					correlationId: null,
				}),
			);
		});
		const [row] = await transaction
			.select()
			.from(notification)
			.where(
				and(
					eq(notification.accountId, team.accountId),
					eq(notification.event, "zelglihof.reservation"),
				),
			);
		assert.ok(row);
		const [mail] = await transaction
			.select({ recipient: queuedMessage.recipient })
			.from(queuedMessage)
			.where(eq(queuedMessage.recipient, team.email));
		assert.equal(mail?.recipient, team.email);
	});
});

test("oversized notification text is bounded instead of failing the transaction", {
	skip,
}, async () => {
	assert.ok(admin);
	await rolledBack(admin, async (transaction) => {
		const team = await seedAccount(transaction, {
			permissions: ["unclet.manage"],
		});
		await dispatchNotification(
			transaction,
			{
				event: "unclet.inquiry",
				site: "unclet",
				entity: "inquiry",
				entityId: id(),
				title: `T${"i".repeat(299)}`,
				body: `B${"o".repeat(4999)}`,
			},
			(recipient) => ({
				id: id(),
				site: "unclet",
				sender: "root@oliumbi.ch",
				recipient: recipient.email,
				replyTo: null,
				subject: "Neue Anfrage",
				text: "Details",
				html: "<p>Details</p>",
				listUnsubscribe: null,
				mailbox: "default",
				correlationId: null,
			}),
		);
		const [row] = await transaction
			.select()
			.from(notification)
			.where(eq(notification.accountId, team.accountId));
		assert.ok(row);
		assert.equal(row.title.length, 240);
		assert.ok(row.title.startsWith("T"));
		assert.ok(row.title.endsWith("…"));
		assert.equal(row.body.length, 4000);
		assert.ok(row.body.startsWith("B"));
		assert.ok(row.body.endsWith("…"));
	});
});

test("dispatch logs a rate-limited warning when no eligible recipient exists", {
	skip,
}, async (context) => {
	assert.ok(admin);
	const warnings: unknown[][] = [];
	context.mock.method(console, "warn", (...args: unknown[]) => {
		warnings.push(args);
	});
	await rolledBack(admin, async (transaction) => {
		await transaction.execute(sql`UPDATE identity.account SET enabled = false`);
		const content = {
			event: "unclet.inquiry" as const,
			site: "unclet" as const,
			entity: "inquiry",
			entityId: null,
			title: "Neue Anfrage",
			body: "Test",
		};
		const email = () => {
			throw new Error("no recipient should receive mail");
		};
		await dispatchNotification(transaction, content, email);
		await dispatchNotification(transaction, content, email);
	});
	assert.equal(warnings.length, 1);
	assert.equal(
		warnings[0]?.[0],
		"notification skipped: no eligible recipients",
	);
	assert.deepEqual(warnings[0]?.[1], {
		site: "unclet",
		event: "unclet.inquiry",
		entity: "inquiry",
		entityId: null,
	});
});

test("site roles see and insert only their own site's notifications", {
	skip,
}, async () => {
	assert.ok(admin);
	await rolledBack(admin, async (transaction) => {
		const zelglihofTeam = await seedAccount(transaction, {
			permissions: ["zelglihof.manage"],
		});
		const uncletTeam = await seedAccount(transaction, {
			permissions: ["unclet.manage"],
		});
		const now = new Date().toISOString();
		await transaction.insert(accountNotification).values([
			{
				accountId: zelglihofTeam.accountId,
				event: "zelglihof.inquiry",
				inApp: true,
				email: true,
				createdAt: now,
				updatedAt: now,
			},
			{
				accountId: uncletTeam.accountId,
				event: "unclet.inquiry",
				inApp: true,
				email: true,
				createdAt: now,
				updatedAt: now,
			},
		]);
		await asRole(transaction, "zelglihof", async () => {
			const recipients = await transaction
				.select({ site: notificationRecipient.site })
				.from(notificationRecipient);
			assert.ok(recipients.length > 0);
			assert.ok(recipients.every((row) => row.site === "zelglihof"));
			const preferences = await transaction
				.select({ event: accountNotification.event })
				.from(accountNotification);
			assert.ok(preferences.length > 0);
			assert.ok(preferences.every((row) => row.event.startsWith("zelglihof.")));
		});
		// Cross-site and non-recipient inserts are rejected by row-level security.
		await asRole(transaction, "zelglihof", async () => {
			const rejected = async (work: () => Promise<unknown>) => {
				await transaction.execute(sql`SAVEPOINT rls_check`);
				let caught: unknown;
				try {
					await work();
				} catch (error) {
					caught = error;
				}
				await transaction.execute(sql`ROLLBACK TO SAVEPOINT rls_check`);
				await transaction.execute(sql`RELEASE SAVEPOINT rls_check`);
				assert.ok(caught, "expected the insert to be rejected");
				assert.equal(sqlErrorOf(caught).code, "42501");
			};
			await rejected(() =>
				transaction.execute(sql`
					INSERT INTO studio.notification (account_id, site, event, entity, title, body)
					VALUES (${uncletTeam.accountId}, 'unclet', 'unclet.inquiry', 'inquiry', 'Test', 'Test')`),
			);
			await rejected(() =>
				transaction.execute(sql`
					INSERT INTO studio.notification (account_id, site, event, entity, title, body)
					VALUES (${zelglihofTeam.accountId}, 'zelglihof', 'unclet.inquiry', 'inquiry', 'Test', 'Test')`),
			);
			await rejected(() =>
				transaction.execute(sql`
					INSERT INTO studio.notification (account_id, site, event, entity, title, body)
					VALUES (${uncletTeam.accountId}, 'zelglihof', 'zelglihof.inquiry', 'inquiry', 'Test', 'Test')`),
			);
		});
	});
});
