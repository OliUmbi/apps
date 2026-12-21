import assert from "node:assert/strict";
import test, { after } from "node:test";
import { sql } from "drizzle-orm";
import { createDocumentSlotRepository } from "../../packages/jublawoma-data/src/document-slot";
import {
	adminDatabase,
	databaseEnabled,
	rolledBack,
	sqlErrorOf,
} from "../support/database";
import { id } from "../support/fixtures";

const skip = !databaseEnabled;
const admin = databaseEnabled ? adminDatabase() : null;
after(async () => {
	await admin?.close();
});

test("document slots map a stable key to an immutable document and block deletion", {
	skip,
}, async () => {
	assert.ok(admin);
	await rolledBack(admin, async (transaction) => {
		const documentId = id();
		const now = new Date().toISOString();
		await transaction.execute(sql`
			INSERT INTO assets.document (id, site, public, slug, byte_count, checksum, created_at, updated_at)
			VALUES (${documentId}, 'jublawoma', true, ${`slot-${documentId.slice(0, 8)}`}, 10, 'abc', ${now}, ${now})`);
		const slots = createDocumentSlotRepository(transaction);
		await slots.assign("join-registration", documentId, new Date(now));

		assert.equal(
			(await slots.get("join-registration"))?.documentId,
			documentId,
		);
		assert.equal((await slots.listByDocument(documentId)).length, 1);

		await transaction.execute(sql`SAVEPOINT document_delete`);
		let failure: unknown;
		try {
			await transaction.execute(
				sql`DELETE FROM assets.document WHERE id = ${documentId}`,
			);
		} catch (error) {
			failure = error;
		}
		await transaction.execute(sql`ROLLBACK TO SAVEPOINT document_delete`);
		await transaction.execute(sql`RELEASE SAVEPOINT document_delete`);
		assert.equal(sqlErrorOf(failure).code, "23001");
	});
});
