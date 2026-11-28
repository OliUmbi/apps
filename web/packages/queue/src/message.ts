export interface QueuedEmail {
	id: string;
	site: string;
	sender: string;
	recipient: string;
	replyTo: string | null;
	subject: string;
	text: string;
	html: string;
	/** Null for transactional mail; the unsubscribe URL for subscriber mail. */
	listUnsubscribe: string | null;
}
