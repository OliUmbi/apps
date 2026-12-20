import { emailMessage } from "@oliumbi/queue/email";
import type { CommitmentItem } from "./donation.types";
import type { CommitmentInput } from "./forms";

export function commitmentNotification(
	input: CommitmentInput,
	item: CommitmentItem,
	reference: string,
	recipientEmail: string,
	senderEmail: string = recipientEmail,
) {
	const text = [
		`Aktion: ${item.title}`,
		`Artikel: ${item.name}`,
		`Menge: ${input.quantity} ${item.unit}`,
		`Name: ${input.name}`,
		`Telefon: ${input.phone}`,
		`Bemerkung: ${input.note || "—"}`,
		`Referenz: ${reference}`,
	].join("\n\n");
	return emailMessage(
		"jublawoma",
		senderEmail,
		recipientEmail,
		"Neue Spenden-Zusage",
		text,
	);
}
