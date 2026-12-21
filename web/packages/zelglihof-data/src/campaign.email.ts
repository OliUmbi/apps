import {
	type MarkdownBlock,
	type MarkdownInline,
	parseSimpleMarkdown,
} from "@oliumbi/contracts";
import { m } from "@oliumbi/i18n/messages";
import { emailMessage } from "@oliumbi/queue/email";
import type {
	CampaignDispatch,
	CampaignOptions,
	CampaignRecipient,
} from "./campaign.types";
import { escapeHtml, newsletterFrame } from "./newsletter.email";

const ink = "#1d291f";
const forest = "#5c6530";
const soft = "#5f6255";

function inlineHtml(nodes: MarkdownInline[]): string {
	return nodes
		.map((node) => {
			switch (node.type) {
				case "strong":
					return `<strong>${escapeHtml(node.value)}</strong>`;
				case "emphasis":
					return `<em>${escapeHtml(node.value)}</em>`;
				case "code":
					return `<code style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;background:#f2ecdf;border-radius:4px;padding:1px 4px">${escapeHtml(node.value)}</code>`;
				case "link":
					return `<a href="${escapeHtml(node.href)}" style="color:${forest};text-decoration:underline">${escapeHtml(node.label)}</a>`;
				default:
					return escapeHtml(node.value);
			}
		})
		.join("");
}

function inlineText(nodes: MarkdownInline[]): string {
	return nodes
		.map((node) =>
			node.type === "link" ? `${node.label} (${node.href})` : node.value,
		)
		.join("");
}

function bodyHtml(blocks: MarkdownBlock[]): string {
	return blocks
		.map((block) => {
			switch (block.type) {
				case "heading": {
					const size = block.level === 1 ? 28 : block.level === 2 ? 22 : 18;
					return `<h${block.level} style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:${size}px;line-height:1.2;color:${ink}">${inlineHtml(block.content)}</h${block.level}>`;
				}
				case "paragraph":
					return `<p style="margin:0 0 16px">${block.lines.map(inlineHtml).join("<br>")}</p>`;
				case "list":
					return `<ul style="margin:0 0 16px;padding-left:22px">${block.items
						.map(
							(item) => `<li style="margin:0 0 6px">${inlineHtml(item)}</li>`,
						)
						.join("")}</ul>`;
				case "quote":
					return `<blockquote style="margin:0 0 16px;border-left:3px solid ${forest};padding-left:14px;color:${soft};font-style:italic">${inlineHtml(block.content)}</blockquote>`;
				case "rule":
					return `<hr style="margin:24px 0;border:0;border-top:1px solid #ded6c7">`;
				default:
					return "";
			}
		})
		.join("");
}

function bodyText(blocks: MarkdownBlock[]): string {
	return blocks
		.map((block) => {
			switch (block.type) {
				case "heading":
					return inlineText(block.content);
				case "paragraph":
					return block.lines.map(inlineText).join("\n");
				case "list":
					return block.items.map((item) => `- ${inlineText(item)}`).join("\n");
				case "quote":
					return `> ${inlineText(block.content)}`;
				case "rule":
					return "---";
				default:
					return "";
			}
		})
		.join("\n\n");
}

function footerText(unsubscribeUrl: string): string {
	return [
		`${m.zelglihof_company_name()} · ${m.zelglihof_postal_address()}`,
		m.zelglihof_newsletter_email_reason(),
		`${m.zelglihof_newsletter_email_unsubscribe()}: ${unsubscribeUrl}`,
	].join("\n");
}

export function campaignEmail(
	campaign: CampaignDispatch,
	recipient: CampaignRecipient,
	options: CampaignOptions,
) {
	const unsubscribeUrl = new URL(
		`/newsletter/unsubscribe/${recipient.unsubscribeToken}`,
		options.publicUrl,
	).href;
	const blocks = parseSimpleMarkdown(campaign.body);
	return emailMessage(
		"zelglihof",
		options.sender,
		recipient.email,
		campaign.subject,
		`${bodyText(blocks)}\n\n${footerText(unsubscribeUrl)}`,
		options.replyTo,
		{
			html: newsletterFrame({
				bodyHtml: bodyHtml(blocks),
				reason: m.zelglihof_newsletter_email_reason(),
				unsubscribeUrl,
			}),
			listUnsubscribe: unsubscribeUrl,
			mailbox: options.mailbox ?? "zelglihof-newsletter",
			correlationId: campaign.id,
		},
	);
}

/*
 * A test uses the saved draft and the same frame. The unsubscribe link is only
 * included when the destination is a stored subscriber; otherwise the one-click
 * header would point at a token the endpoint cannot resolve.
 */
export function campaignTestEmail(
	campaign: CampaignDispatch,
	email: string,
	unsubscribeToken: string | null,
	options: CampaignOptions,
) {
	const unsubscribeUrl = unsubscribeToken
		? new URL(`/newsletter/unsubscribe/${unsubscribeToken}`, options.publicUrl)
				.href
		: null;
	const blocks = parseSimpleMarkdown(campaign.body);
	const text = [
		bodyText(blocks),
		"",
		`${m.zelglihof_company_name()} · ${m.zelglihof_postal_address()}`,
		m.zelglihof_newsletter_email_reason(),
		...(unsubscribeUrl
			? [`${m.zelglihof_newsletter_email_unsubscribe()}: ${unsubscribeUrl}`]
			: [m.zelglihof_newsletter_email_test_note()]),
	].join("\n");
	return emailMessage(
		"zelglihof",
		options.sender,
		email,
		`[${m.zelglihof_newsletter_email_test_subject()}] ${campaign.subject}`,
		text,
		options.replyTo,
		{
			html: newsletterFrame({
				bodyHtml: bodyHtml(blocks),
				reason: m.zelglihof_newsletter_email_reason(),
				unsubscribeUrl,
				testNote: unsubscribeUrl
					? undefined
					: m.zelglihof_newsletter_email_test_note(),
			}),
			listUnsubscribe: unsubscribeUrl ?? undefined,
			mailbox: options.mailbox ?? "zelglihof-newsletter",
		},
	);
}
