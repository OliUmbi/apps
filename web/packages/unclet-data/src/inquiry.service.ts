import { randomUUID } from "node:crypto";
import { mapErrors } from "@oliumbi/contracts";
import type { DatabasePool } from "@oliumbi/database";
import { m } from "@oliumbi/i18n/messages";
import { dispatchNotification } from "@oliumbi/notifications";
import { createQueueClient } from "@oliumbi/queue";
import { referenceFor } from "@oliumbi/queue/email";
import { type InquirySubmissionInput, inquirySchema } from "./forms";
import { inquiryConfirmation, inquiryNotification } from "./inquiry.email";
import { createInquirySubmissionRepository } from "./inquiry.repository";

export interface InquiryPlan {
	outcome: "accepted";
	insert: boolean;
}

// Pure decision point: a replayed submission reports the original outcome and writes nothing.
export function decideInquiry(input: { replayed: boolean }): InquiryPlan {
	return { outcome: "accepted", insert: !input.replayed };
}

export function createInquiryService(
	database: DatabasePool,
	inboxEmail: string,
	senderEmail: string = inboxEmail,
) {
	return {
		async submit(input: InquirySubmissionInput) {
			// One boundary: schema failures leave typed as validation verdicts and
			// driver failures as classified conflict/not-found/internal errors.
			return mapErrors(async () => {
				const values = inquirySchema.parse(input);
				const reference = referenceFor(values.submissionId);
				// Honeypot (X-04): a filled `website` marks a scripted submit; it is
				// dropped silently - success-shaped answer, no row, no queued email - so
				// the bot learns nothing. Throttling beyond this stays the deliberate
				// proxy rate-limit gap (see documentation/work/tech-debt.md, TD-01).
				if (values.website) return { outcome: "accepted" as const, reference };
				return database.transaction(async (transaction) => {
					const repository = createInquirySubmissionRepository(transaction);
					const plan = decideInquiry({
						replayed:
							(await repository.findBySubmissionId(values.submissionId)) !==
							null,
					});
					// The unique submission index absorbs a lost insert race to one row
					// and one set of notifications.
					const inquiryId = randomUUID();
					if (
						plan.insert &&
						(await repository.insert(inquiryId, values, new Date()))
					) {
						const body = [
							values.email,
							values.phone,
							values.date,
							`${values.guests} Gäste`,
							values.note,
						]
							.filter(Boolean)
							.join(" · ");
						await dispatchNotification(
							transaction,
							{
								event: "unclet.inquiry",
								site: "unclet",
								entity: "inquiry",
								entityId: inquiryId,
								title: m.unclet_notification_inquiry_title({
									name: values.name,
								}),
								body,
							},
							(recipient) =>
								inquiryNotification(
									values,
									reference,
									recipient.email,
									senderEmail,
								),
						);
						await createQueueClient(transaction).enqueue(
							inquiryConfirmation(values, reference, inboxEmail, senderEmail),
						);
					}
					return { outcome: plan.outcome, reference };
				});
			});
		},
	};
}
