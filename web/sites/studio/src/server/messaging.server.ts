import { createMessagingClient } from "@oliumbi/messaging";

export const messaging = createMessagingClient({
	baseUrl: () => process.env.MESSAGING_SERVICE_URL ?? "http://localhost:8082",
	token: () => process.env.MESSAGING_INTERNAL_AUTHORIZATION_TOKEN,
});
