export interface QueuedEmail {
	id: string;
	site: string;
	/** Mailbox key the messaging worker uses to select SMTP credentials. */
	mailbox: string;
	/** Optional campaign correlation id for delivery summaries. */
	correlationId: string | null;
	sender: string;
	recipient: string;
	replyTo: string | null;
	subject: string;
	text: string;
	html: string;
	/** Null for transactional mail; the unsubscribe URL for subscriber mail. */
	listUnsubscribe: string | null;
}
