import { guardRepository } from "@oliumbi/contracts";
import type { DatabaseExecutor } from "@oliumbi/database";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { documentSlot } from "./schema";

export const documentSlotKeys = [
	"join-registration",
	"events-calendar",
	"privacy-policy",
] as const;
export const documentSlotKeySchema = z.enum(documentSlotKeys);
export type DocumentSlotKey = z.infer<typeof documentSlotKeySchema>;

/** Public path of a stable website slot; the linked document can change. */
export function documentSlotUrl(key: DocumentSlotKey) {
	return `/dokumente/${key}`;
}

export function createDocumentSlotRepository(db: DatabaseExecutor) {
	return guardRepository({
		list() {
			return db.select().from(documentSlot).orderBy(asc(documentSlot.key));
		},
		listByDocument(documentId: string) {
			return db
				.select()
				.from(documentSlot)
				.where(eq(documentSlot.documentId, documentId));
		},
		async get(key: DocumentSlotKey) {
			const [record] = await db
				.select()
				.from(documentSlot)
				.where(eq(documentSlot.key, key))
				.limit(1);
			return record ?? null;
		},
		async assign(key: DocumentSlotKey, documentId: string, now: Date) {
			const timestamp = now.toISOString();
			const [record] = await db
				.insert(documentSlot)
				.values({
					key,
					documentId,
					createdAt: timestamp,
					updatedAt: timestamp,
				})
				.onConflictDoUpdate({
					target: documentSlot.key,
					set: { documentId, updatedAt: timestamp },
				})
				.returning();
			return record;
		},
	});
}
