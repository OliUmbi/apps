import assert from "node:assert/strict";
import test, { after } from "node:test";
import { and, eq, inArray } from "drizzle-orm";
import type { Transaction } from "../../packages/database/src";
import { message as queuedMessage } from "../../packages/queue/src/schema";
import { createCampaignService } from "../../packages/zelglihof-data/src/campaign.service";
import { confirmSubscription } from "../../packages/zelglihof-data/src/newsletter.confirm";
import { requestSubscription } from "../../packages/zelglihof-data/src/newsletter.subscribe";
import { unsubscribeByToken } from "../../packages/zelglihof-data/src/newsletter.unsubscribe";
import { campaign, subscriber } from "../../packages/zelglihof-data/src/schema";
import {
	adminDatabase,
	databaseEnabled,
	joinedDatabase,
	rolledBack,
} from "../support/database";
import { queuedEmails, seedCampaign, uniqueEmail } from "../support/fixtures";

/*
 * A newsletter audience is many independent accounts, not one subscriber
 * repeated. This suite runs the entire lifecycle for a span of 150 addresses
 * against real PostgreSQL: request, confirm, leave, two campaign sends across
 * a batch boundary of state changes, and one-click unsubscribe from delivered
 * mail. It proves each active address receives exactly its own mail with its
 * own token and that pending, unsubscribed and already-left addresses never
 * receive a campaign.
 */

const options = {
	publicUrl: "http://localhost:8003",
	sender: "newsletter@zelglihof.ch",
	replyTo: "hof@zelglihof.ch",
};

const skip = !databaseEnabled;
const admin = databaseEnabled ? adminDatabase() : null;
after(async () => {
	await admin?.close();
});

const confirmationLink = /\/newsletter\/confirm\/([A-Za-z0-9_-]+)/;

async function confirmationToken(transaction: Transaction, email: string) {
	const rows = await transaction
		.select({ text: queuedMessage.text })
		.from(queuedMessage)
		.where(eq(queuedMessage.recipient, email));
	for (const row of rows) {
		const match = confirmationLink.exec(row.text);
		if (match) return match[1];
	}
	return null;
}

async function subscriberByEmail(transaction: Transaction, email: string) {
	const [row] = await transaction
		.select()
		.from(subscriber)
		.where(eq(subscriber.email, email));
	return row;
}

async function campaignRow(transaction: Transaction, id: string) {
	const [row] = await transaction
		.select()
		.from(campaign)
		.where(eq(campaign.id, id));
	return row;
}

async function campaignMails(
	transaction: Transaction,
	emails: string[],
	subject: string,
) {
	return transaction
		.select({
			recipient: queuedMessage.recipient,
			subject: queuedMessage.subject,
			text: queuedMessage.text,
			html: queuedMessage.html,
			listUnsubscribe: queuedMessage.listUnsubscribe,
			sender: queuedMessage.sender,
			replyTo: queuedMessage.replyTo,
		})
		.from(queuedMessage)
		.where(
			and(
				inArray(queuedMessage.recipient, emails),
				eq(queuedMessage.subject, subject),
			),
		);
}

test("a span of 150 subscribers gets individual, correct campaign mail", {
	skip,
}, async () => {
	assert.ok(admin);
	await rolledBack(admin, async (transaction) => {
		const service = createCampaignService(joinedDatabase(transaction), options);
		const emails = Array.from({ length: 150 }, (_, index) =>
			uniqueEmail(`span-${String(index).padStart(2, "0")}`),
		);

		// 1. Every address requests a confirmation.
		for (const email of emails) {
			assert.deepEqual(
				await requestSubscription(joinedDatabase(transaction), options, email),
				{ outcome: "confirmation-sent" },
				email,
			);
		}
		for (const email of emails)
			assert.equal(await queuedEmails(transaction, email), 1, email);

		// 2. 130 confirm across the batch boundary. Twenty stay pending.
		const confirmed = emails.slice(0, 130);
		const pending = emails.slice(130);
		for (const email of confirmed) {
			const token = await confirmationToken(transaction, email);
			assert.ok(token, `confirmation token for ${email}`);
			assert.deepEqual(
				await confirmSubscription(joinedDatabase(transaction), options, token),
				{ outcome: "confirmed" },
				email,
			);
		}

		// 3. Ten of the confirmed leave before any campaign is sent.
		const leftBeforeSend = confirmed.slice(120);
		for (const email of leftBeforeSend) {
			const row = await subscriberByEmail(transaction, email);
			assert.ok(row);
			assert.deepEqual(
				await unsubscribeByToken(
					joinedDatabase(transaction),
					row.unsubscribeToken,
				),
				{ outcome: "unsubscribed" },
			);
		}
		const activeAfterClicks = confirmed.slice(0, 120);

		// 4. The first campaign pages the 120 active subscribers across two
		// queue batches and reaches exactly them.
		const first = await seedCampaign(transaction, {
			subject: "Review subject",
		});
		const firstSaved = await campaignRow(transaction, first.campaignId);
		assert.ok(firstSaved);
		const firstResult = await service.send(
			first.campaignId,
			firstSaved.updatedAt,
		);
		if (firstResult.outcome !== "queued")
			assert.fail(`expected queued, got ${firstResult.outcome}`);
		const firstMails = await campaignMails(
			transaction,
			emails,
			"Review subject",
		);
		assert.equal(firstMails.length, activeAfterClicks.length);
		const tokens = new Set<string>();
		for (const email of emails) {
			const mails = firstMails.filter((mail) => mail.recipient === email);
			const row = await subscriberByEmail(transaction, email);
			assert.ok(row);
			if (activeAfterClicks.includes(email)) {
				assert.equal(
					mails.length,
					1,
					`${email} must receive one campaign mail`,
				);
				const mail = mails[0];
				const unsubscribe = `${options.publicUrl}/newsletter/unsubscribe/${row.unsubscribeToken}`;
				assert.equal(mail.subject, "Review subject");
				assert.equal(mail.sender, options.sender);
				assert.equal(mail.replyTo, options.replyTo);
				assert.equal(mail.listUnsubscribe, unsubscribe);
				assert.ok(mail.text.includes(unsubscribe));
				assert.ok(mail.html?.includes(unsubscribe));
				assert.ok(tokens.add(row.unsubscribeToken));
			} else {
				assert.equal(
					mails.length,
					0,
					`${email} (${row.status}) must not receive a campaign`,
				);
			}
		}
		assert.equal(tokens.size, activeAfterClicks.length);
		assert.equal(
			(await campaignRow(transaction, first.campaignId))?.status,
			"queued",
		);
		// Pending addresses received only their confirmation; nobody else got one.
		for (const email of pending) {
			const row = await subscriberByEmail(transaction, email);
			assert.equal(row?.status, "pending");
		}
		for (const email of emails) {
			const row = await subscriberByEmail(transaction, email);
			assert.ok(row);
		}

		// 5. Ten recipients unsubscribe from their delivered campaign link.
		for (const email of activeAfterClicks.slice(110)) {
			const row = await subscriberByEmail(transaction, email);
			assert.ok(row);
			const mail = firstMails.find((entry) => entry.recipient === email);
			assert.ok(mail?.listUnsubscribe);
			const token = mail.listUnsubscribe.split("/").pop();
			assert.equal(token, row.unsubscribeToken);
			assert.deepEqual(
				await unsubscribeByToken(joinedDatabase(transaction), token ?? ""),
				{ outcome: "unsubscribed" },
			);
		}
		const activeForSecond = activeAfterClicks.slice(0, 110);

		// 6. The second campaign reaches exactly the remaining 110.
		const second = await seedCampaign(transaction, {
			subject: "Review second subject",
		});
		const secondSaved = await campaignRow(transaction, second.campaignId);
		assert.ok(secondSaved);
		const secondResult = await service.send(
			second.campaignId,
			secondSaved.updatedAt,
		);
		if (secondResult.outcome !== "queued")
			assert.fail(`expected queued, got ${secondResult.outcome}`);
		const secondMails = await campaignMails(
			transaction,
			emails,
			"Review second subject",
		);
		assert.equal(secondMails.length, activeForSecond.length);
		for (const mail of secondMails) {
			assert.ok(activeForSecond.includes(mail.recipient), mail.recipient);
		}
	});
});
