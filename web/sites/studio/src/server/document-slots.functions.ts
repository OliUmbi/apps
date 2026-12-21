import { AppError, idSchema } from "@oliumbi/contracts";
import {
	createDocumentSlotRepository,
	documentSlotKeySchema,
	documentSlotKeys,
} from "@oliumbi/jublawoma-data/document-slot";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { assets } from "./assets.server";
import { recordAudit } from "./audit.server";
import { database } from "./database.server";
import { studioAuthorization } from "./studio-authorization";

export const listDocumentSlots = createServerFn({ method: "GET" })
	.middleware([studioAuthorization("jublawoma")])
	.handler(async () => {
		const repository = createDocumentSlotRepository(database.db);
		const rows = await repository.list();
		const byKey = new Map(rows.map((row) => [row.key, row]));
		const slots = await Promise.all(
			documentSlotKeys.map(async (key) => {
				const row = byKey.get(key);
				if (!row?.documentId) return { key, document: null, updatedAt: null };
				try {
					const document = await assets.documents.get(
						"jublawoma",
						row.documentId,
					);
					return { key, document, updatedAt: row.updatedAt };
				} catch {
					return { key, document: null, updatedAt: row.updatedAt };
				}
			}),
		);
		const documents = await assets.documents.list("jublawoma", 0, 100);
		return { slots, documents: documents.items };
	});

export const assignDocumentSlot = createServerFn({ method: "POST" })
	.middleware([studioAuthorization("jublawoma")])
	.validator(z.object({ key: documentSlotKeySchema, documentId: idSchema }))
	.handler(async ({ data, context }) => {
		const document = await assets.documents.get("jublawoma", data.documentId);
		if (!document.visible)
			throw new AppError(
				"validation",
				"Only public documents can be linked to a website slot",
			);
		const row = await createDocumentSlotRepository(database.db).assign(
			data.key,
			data.documentId,
			new Date(),
		);
		await recordAudit(context.actor, {
			site: "jublawoma",
			action: "document_slot.assign",
			entity: "document_slot",
			entityId: data.key,
			summary: document.filename,
		});
		return row;
	});
