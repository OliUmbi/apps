import { proxyPublicDocument } from "@oliumbi/assets/public-document.server";
import {
	createDocumentSlotRepository,
	documentSlotKeySchema,
} from "@oliumbi/jublawoma-data/document-slot";
import { createFileRoute } from "@tanstack/react-router";
import { database } from "../server/database.server";

const legacyDocuments: Record<string, string> = {
	"join-registration": "/assets/documents/Anmeldung-Jubla-Woma.pdf",
	"events-calendar": "/assets/documents/Jahreskalender-Jubla-Woma.pdf",
	"privacy-policy":
		"/assets/documents/Datenschutzerkl%C3%A4rung-Jubla-Woma.pdf",
};

export const Route = createFileRoute("/documents/$slot")({
	server: {
		handlers: {
			GET: async ({ params, request }) => {
				const parsed = documentSlotKeySchema.safeParse(params.slot);
				if (!parsed.success) return new Response(null, { status: 404 });
				const slot = await createDocumentSlotRepository(database.db).get(
					parsed.data,
				);
				if (!slot?.documentId) {
					const legacy = legacyDocuments[parsed.data];
					return legacy
						? new Response(null, {
								status: 302,
								headers: { Location: legacy },
							})
						: new Response(null, { status: 404 });
				}
				return proxyPublicDocument(request, slot.documentId);
			},
		},
	},
});
