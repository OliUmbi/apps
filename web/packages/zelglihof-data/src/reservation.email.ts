import { emailMessage } from "@oliumbi/queue/email";
import type { ReservationInput } from "./forms";
import type { ReservableVariant } from "./reservation.types";

function reservationDetails(
	input: ReservationInput,
	variant: ReservableVariant,
	reference: string,
) {
	return [
		input.name,
		input.phone,
		input.email,
		variant.productName,
		variant.variantName,
		String(input.quantity),
		input.note,
		reference,
	].join("\n");
}

// Team notification: one per subscribed recipient account, Reply-To the customer.
export function reservationNotification(
	input: ReservationInput,
	variant: ReservableVariant,
	reference: string,
	recipientEmail: string,
	senderEmail: string = recipientEmail,
) {
	return emailMessage(
		"zelglihof",
		senderEmail,
		recipientEmail,
		"Neue Reservation",
		reservationDetails(input, variant, reference),
		input.email || undefined,
	);
}

// Customer confirmation: always sent to the address the customer entered.
export function reservationConfirmation(
	input: ReservationInput,
	variant: ReservableVariant,
	reference: string,
	inboxEmail: string,
	senderEmail: string = inboxEmail,
) {
	return emailMessage(
		"zelglihof",
		senderEmail,
		input.email,
		"Deine Reservation beim Zelglihof",
		reservationDetails(input, variant, reference),
		inboxEmail,
	);
}
