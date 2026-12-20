import { randomUUID } from "node:crypto";
import { mapErrors } from "@oliumbi/contracts";
import type { DatabasePool } from "@oliumbi/database";
import { m } from "@oliumbi/i18n/messages";
import { dispatchNotification } from "@oliumbi/notifications";
import { referenceFor } from "@oliumbi/queue/email";
import { type ContactInput, contactSchema } from "./forms";
import { inquiryNotification, inquirySubjectLabel } from "./inquiry.email";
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
	senderEmail = "hof@zelglihof-maegenwil.ch",
) {
	return {
		async submit(input: ContactInput) {
			// One boundary: schema failures leave typed as validation verdicts and
			// driver failures as classified conflict/not-found/internal errors.
			return mapErrors(async () => {
				const values = contactSchema.parse(input);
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
						await dispatchNotification(
							transaction,
							{
								event: "zelglihof.inquiry",
								site: "zelglihof",
								entity: "inquiry",
								entityId: inquiryId,
								title: m.zelglihof_notification_inquiry_title({
									name: values.name,
								}),
								body: m.zelglihof_notification_inquiry_body({
									subject: inquirySubjectLabel(values.subject),
									message: values.message,
								}),
							},
							(recipient) =>
								inquiryNotification(
									values,
									reference,
									recipient.email,
									senderEmail,
								),
						);
					}
					return { outcome: plan.outcome, reference };
				});
			});
		},
	};
}
