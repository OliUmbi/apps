import { emailMessage } from "@oliumbi/queue/email";
import type { ContactInput, InquirySubject } from "./forms";

const subjects: Record<InquirySubject, string> = {
	hofladen: "Hofladen",
	reservation: "Reservation",
	hof: "Hof",
	other: "Allgemein",
};

export function inquirySubjectLabel(subject: InquirySubject): string {
	return subjects[subject];
}

export function inquiryNotification(
	input: ContactInput,
	reference: string,
	recipientEmail: string,
	senderEmail: string = recipientEmail,
) {
	const text = [
		`Name: ${input.name}`,
		`E-Mail: ${input.email || "—"}`,
		`Telefon: ${input.phone}`,
		`Anliegen: ${subjects[input.subject]}`,
		`Nachricht:\n${input.message}`,
		`Referenz: ${reference}`,
	].join("\n\n");
	return emailMessage(
		"zelglihof",
		senderEmail,
		recipientEmail,
		"Neue Hofanfrage",
		text,
		input.email || undefined,
	);
}
