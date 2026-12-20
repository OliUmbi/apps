import { m } from "@oliumbi/i18n/messages";
import { emailMessage } from "@oliumbi/queue/email";
import type { InquirySubmissionInput } from "./forms";

export function inquiryNotification(
	input: InquirySubmissionInput,
	reference: string,
	recipientEmail: string,
	senderEmail: string = recipientEmail,
) {
	const details = [
		input.name,
		input.email,
		input.phone,
		input.date,
		input.location,
		String(input.guests),
		input.note,
		reference,
	].join("\n");
	return emailMessage(
		"unclet",
		senderEmail,
		recipientEmail,
		m.unclet_inquiry_email_admin_subject(),
		details,
		input.email || undefined,
	);
}

export function inquiryConfirmation(
	input: InquirySubmissionInput,
	reference: string,
	inboxEmail: string,
	senderEmail: string = inboxEmail,
) {
	return emailMessage(
		"unclet",
		senderEmail,
		input.email,
		m.unclet_inquiry_email_customer_subject(),
		m.unclet_inquiry_email_customer_body({ reference }),
		inboxEmail,
	);
}
