import { guardRepository } from "@oliumbi/contracts";
import type { Transaction } from "@oliumbi/database";
import { and, eq, gt, sql } from "drizzle-orm";
import type { CampaignDispatch, CampaignRecipient } from "./campaign.types";
import { campaign, subscriber } from "./schema";

// Dispatch workflow repository: loads the campaign and its recipients for one
// send run. Named for its role so it never reads like the studio CRUD
// repository in content/campaign.repository.ts.
export function createCampaignDispatchRepository(transaction: Transaction) {
	return guardRepository({
		async lock(id: string): Promise<CampaignDispatch | undefined> {
			const [record] = await transaction
				.select({
					id: campaign.id,
					subject: campaign.subject,
					body: campaign.body,
					status: campaign.status,
				})
				.from(campaign)
				.where(eq(campaign.id, id))
				.for("update");
			return record;
		},
		// A test send reads the saved row without locking or changing its status.
		async find(id: string): Promise<CampaignDispatch | undefined> {
			const [record] = await transaction
				.select({
					id: campaign.id,
					subject: campaign.subject,
					body: campaign.body,
					status: campaign.status,
				})
				.from(campaign)
				.where(eq(campaign.id, id));
			return record;
		},
		async recipientByEmail(email: string): Promise<CampaignRecipient | null> {
			const [record] = await transaction
				.select({
					id: subscriber.id,
					email: subscriber.email,
					unsubscribeToken: subscriber.unsubscribeToken,
				})
				.from(subscriber)
				.where(eq(subscriber.email, email));
			return record ?? null;
		},
		// The send bound needs the real active-audience size before a single
		// message is queued; the count runs inside the campaign's transaction.
		async countRecipients(): Promise<number> {
			const [row] = await transaction
				.select({ count: sql<number>`count(*)::int` })
				.from(subscriber)
				.where(eq(subscriber.status, "active"));
			return row?.count ?? 0;
		},
		recipients(
			afterId: string | null,
			limit: number,
		): Promise<CampaignRecipient[]> {
			return transaction
				.select({
					id: subscriber.id,
					email: subscriber.email,
					unsubscribeToken: subscriber.unsubscribeToken,
				})
				.from(subscriber)
				.where(
					and(
						eq(subscriber.status, "active"),
						afterId ? gt(subscriber.id, afterId) : undefined,
					),
				)
				.orderBy(subscriber.id)
				.limit(limit)
				.for("share");
		},
		async markQueued(id: string, now: Date, recipientCount: number) {
			await transaction
				.update(campaign)
				.set({
					status: "queued",
					recipientCount,
					updatedAt: now.toISOString(),
				})
				.where(eq(campaign.id, id));
		},
	});
}
