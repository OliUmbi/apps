import { createHash, randomUUID } from "node:crypto";
import type { QueuedEmail } from "./message";

function escapeHtml(value: string) {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#039;");
}

export interface EmailMessageOptions {
	html?: string;
	/** Absolute URL for the List-Unsubscribe header; the one-click POST route exists. */
	listUnsubscribe?: string;
	/** Mailbox key selecting the messaging SMTP credentials; defaults to shared. */
	mailbox?: string;
	/** Campaign id used only for delivery aggregation, never exposed in content. */
	correlationId?: string;
}

export function emailMessage(
	site: string,
	sender: string,
	recipient: string,
	subject: string,
	text: string,
	replyTo?: string,
	options?: EmailMessageOptions,
): QueuedEmail {
	return {
		id: randomUUID(),
		site,
		mailbox: options?.mailbox ?? "default",
		correlationId: options?.correlationId ?? null,
		sender,
		recipient,
		replyTo: replyTo ?? null,
		subject,
		text,
		html:
			options?.html ?? `<p>${escapeHtml(text).replaceAll("\n", "<br>")}</p>`,
		listUnsubscribe: options?.listUnsubscribe ?? null,
	};
}

const REFERENCE_LENGTH = 12;

/**
 * Derived from the submission id, so a retry of the same submission reports the
 * same reference. Hashing keeps the reference from disclosing the idempotency
 * key and from being guessed from row order.
 */
export function referenceFor(submissionId: string) {
	return createHash("sha256")
		.update(submissionId)
		.digest("hex")
		.slice(0, REFERENCE_LENGTH)
		.toUpperCase();
}
