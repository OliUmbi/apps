import { randomUUID } from "node:crypto";
import { mapErrors } from "@oliumbi/contracts";
import type { DatabasePool } from "@oliumbi/database";
import { m } from "@oliumbi/i18n/messages";
import { dispatchNotification } from "@oliumbi/notifications";
import { createQueueClient } from "@oliumbi/queue";
import { referenceFor } from "@oliumbi/queue/email";
import { type ReservationInput, reservationSchema } from "./forms";
import {
	reservationConfirmation,
	reservationNotification,
} from "./reservation.email";
import { createReservationRepository } from "./reservation.repository";
import type { ReservationPlan, ReservationResult } from "./reservation.types";

/*
 * The availability model (state + catalog key) re-exports through this entry
 * point because the package export map is deliberate and small: only its
 * entries may cross the package boundary, and `reservation.types` is not one.
 */
export type {
	AvailabilityLabelKey,
	AvailableProduct,
	AvailableVariant,
	ProductAvailability,
	ProductAvailabilityState,
	VariantStock,
	VariantStockLabelKey,
	VariantStockState,
} from "./reservation.types";

// Pure decision point: a replayed submission reports the original outcome and writes nothing.
export function decideReservation(input: {
	replayed: boolean;
	available: boolean;
	stock: number | null;
	quantity: number;
}): ReservationPlan {
	if (input.replayed) return { outcome: "reserved", insert: false };
	if (
		!input.available ||
		(input.stock !== null && input.stock < input.quantity)
	)
		return { outcome: "unavailable", insert: false };
	return { outcome: "reserved", insert: true };
}

export function createReservationService(
	database: DatabasePool,
	inboxEmail: string,
	senderEmail: string = inboxEmail,
) {
	return {
		async reserve(input: ReservationInput): Promise<ReservationResult> {
			// One boundary: schema failures leave typed as validation verdicts and
			// driver failures as classified conflict/not-found/internal errors.
			return mapErrors(async () => {
				const values = reservationSchema.parse(input);
				const reference = referenceFor(values.submissionId);
				const reserved: ReservationResult = { outcome: "reserved", reference };
				// Honeypot (X-04): a filled `website` marks a scripted submit; it is
				// dropped silently - success-shaped answer, no row, no stock change,
				// no queued email - so the bot learns nothing. Throttling beyond this
				// stays the deliberate proxy rate-limit gap (see
				// documentation/work/tech-debt.md, TD-01).
				if (values.website) return reserved;
				return database.transaction(async (transaction) => {
					const repository = createReservationRepository(transaction);
					// The variant lock serializes concurrent fills; after it, a retry
					// sees the original row and reports its outcome unchanged.
					const variant = await repository.lockVariant(values);
					const plan = decideReservation({
						replayed:
							(await repository.findBySubmissionId(values.submissionId)) !==
							null,
						available: variant?.available ?? false,
						stock: variant?.quantity ?? null,
						quantity: values.quantity,
					});
					if (plan.outcome !== "reserved") return { outcome: plan.outcome };
					// Insert before the stock decrement so a lost insert race (unique
					// submission index) leaves no second decrement and no second emails.
					const now = new Date();
					const reservationId = randomUUID();
					if (
						plan.insert &&
						variant &&
						(await repository.insert(reservationId, values, variant, now))
					) {
						await repository.decrementStock(
							values.variantId,
							values.quantity,
							now,
						);
						await dispatchNotification(
							transaction,
							{
								event: "zelglihof.reservation",
								site: "zelglihof",
								entity: "product-reservation",
								entityId: reservationId,
								title: m.zelglihof_notification_reservation_title({
									product: variant.productName,
								}),
								body: m.zelglihof_notification_reservation_body({
									name: values.name,
									quantity: values.quantity,
									variant: variant.variantName,
									phone: values.phone,
								}),
							},
							(recipient) =>
								reservationNotification(
									values,
									variant,
									reference,
									recipient.email,
									senderEmail,
								),
						);
						if (values.email) {
							await createQueueClient(transaction).enqueue(
								reservationConfirmation(
									values,
									variant,
									reference,
									inboxEmail,
									senderEmail,
								),
							);
						}
					}
					return reserved;
				});
			});
		},
	};
}
