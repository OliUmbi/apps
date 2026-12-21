import { m } from "@oliumbi/i18n/messages";
import { emailMessage } from "@oliumbi/queue/email";
import type { NewsletterOptions } from "./newsletter.types";

const ink = "#1d291f";
const forest = "#5c6530";
const oat = "#f2ecdf";
const line = "#ded6c7";
const soft = "#5f6255";

export function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#039;");
}

/*
 * One neutral frame for subscriber mail: a light page, a white card and a
 * footer that names the sender and how to leave the list. Inline styles and a
 * table wrapper keep it intact in mail clients that ignore stylesheet rules.
 */
export function newsletterFrame({
	bodyHtml,
	reason,
	unsubscribeUrl,
	testNote,
}: {
	bodyHtml: string;
	reason?: string;
	unsubscribeUrl?: string | null;
	testNote?: string;
}): string {
	const footer = [
		reason ? `<p style="margin:0 0 6px">${escapeHtml(reason)}</p>` : "",
		testNote
			? `<p style="margin:0 0 6px;color:${forest}">${escapeHtml(testNote)}</p>`
			: "",
		unsubscribeUrl
			? `<p style="margin:8px 0 0"><a href="${escapeHtml(unsubscribeUrl)}" style="color:${forest};text-decoration:underline">${escapeHtml(m.zelglihof_newsletter_email_unsubscribe())}</a></p>`
			: "",
	]
		.filter(Boolean)
		.join("");
	return `<!doctype html>
<html lang="de">
<head><meta charset="utf-8"><title>${escapeHtml(m.zelglihof_newsletter_email_label())}</title></head>
<body style="margin:0;padding:0;background:${oat}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${oat};padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:#ffffff;border:1px solid ${line};border-radius:12px;overflow:hidden">
<tr><td style="padding:20px 28px;border-bottom:1px solid ${line};font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:${ink}">
${escapeHtml(m.zelglihof_brand())}<span style="font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${forest};padding-left:10px">${escapeHtml(m.zelglihof_newsletter_email_label())}</span>
</td></tr>
<tr><td style="padding:28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.65;color:${ink}">
${bodyHtml}
</td></tr>
<tr><td style="padding:20px 28px;border-top:1px solid ${line};font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:${soft}">
<p style="margin:0 0 6px;font-weight:700;color:${ink}">${escapeHtml(m.zelglihof_company_name())} · ${escapeHtml(m.zelglihof_postal_address())}</p>
${footer}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function confirmationEmail(
	options: NewsletterOptions,
	email: string,
	token: string,
) {
	const url = new URL(`/newsletter/confirm/${token}`, options.publicUrl).href;
	const text = `Bitte bestätige deine Anmeldung innerhalb von 48 Stunden:\n${url}\n\nFalls du dich nicht angemeldet hast, kannst du diese Nachricht ignorieren.`;
	return emailMessage(
		"zelglihof",
		options.sender,
		email,
		"Newsletter bestätigen",
		text,
		options.replyTo,
		{
			html: newsletterFrame({
				bodyHtml: `<p style="margin:0 0 16px">Bitte bestätige deine Anmeldung innerhalb von 48 Stunden:</p><p style="margin:0 0 16px"><a href="${escapeHtml(url)}" style="color:${forest};text-decoration:underline">Anmeldung bestätigen</a></p><p style="margin:0">Falls du dich nicht angemeldet hast, kannst du diese Nachricht ignorieren.</p>`,
				reason: m.zelglihof_newsletter_email_reason(),
			}),
			mailbox: options.mailbox ?? "zelglihof-newsletter",
		},
	);
}
export function welcomeEmail(
	options: NewsletterOptions,
	email: string,
	token: string,
) {
	const unsubscribeUrl = new URL(
		`/newsletter/unsubscribe/${token}`,
		options.publicUrl,
	).href;
	const text = `Danke für deine Anmeldung.\n\nAbmelden: ${unsubscribeUrl}`;
	return emailMessage(
		"zelglihof",
		options.sender,
		email,
		"Willkommen beim Zelglihof",
		text,
		options.replyTo,
		{
			html: newsletterFrame({
				bodyHtml: `<p style="margin:0 0 16px">Danke für deine Anmeldung. Ab jetzt bekommst du die Hofpost, wenn es vom Hof etwas zu erzählen gibt.</p>`,
				reason: m.zelglihof_newsletter_email_reason(),
				unsubscribeUrl,
			}),
			listUnsubscribe: unsubscribeUrl,
			mailbox: options.mailbox ?? "zelglihof-newsletter",
		},
	);
}
