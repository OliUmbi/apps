import {
	type ContactInput,
	contactSchema,
} from "@oliumbi/zelglihof-data/forms";
import { createInquiryService } from "@oliumbi/zelglihof-data/inquiry.service";
import { createServerFn } from "@tanstack/react-start";
import { database } from "../server/database.server";

export const sendContactInquiry = createServerFn({ method: "POST" })
	.validator(contactSchema)
	.handler(({ data }) => saveContactInquiry(data));

function saveContactInquiry(input: ContactInput) {
	const requestsEmail =
		process.env.ZELGLIHOF_REQUESTS_EMAIL ?? "hof@zelglihof-maegenwil.ch";
	return createInquiryService(
		database,
		requestsEmail,
		process.env.MESSAGING_SENDER_EMAIL ?? requestsEmail,
	).submit(input);
}
