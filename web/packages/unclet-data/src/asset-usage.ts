import { guardRepository } from "@oliumbi/contracts";
import type { DatabaseExecutor } from "@oliumbi/database";
import { eq } from "drizzle-orm";
import { showcase, showcaseImage } from "./schema";

export interface ImageUsage {
	site: "unclet";
	section: "unclet.showcase";
	recordId: string;
	label: string;
	field: "image" | "gallery";
}

export function createImageUsageRepository(db: DatabaseExecutor) {
	return guardRepository({
		async list(imageId: string): Promise<ImageUsage[]> {
			const [covers, gallery] = await Promise.all([
				db
					.select({ id: showcase.id, label: showcase.title })
					.from(showcase)
					.where(eq(showcase.imageId, imageId)),
				db
					.select({ id: showcase.id, label: showcase.title })
					.from(showcaseImage)
					.innerJoin(showcase, eq(showcaseImage.showcaseId, showcase.id))
					.where(eq(showcaseImage.imageId, imageId)),
			]);
			return [
				...covers.map((row) => ({
					site: "unclet" as const,
					section: "unclet.showcase" as const,
					recordId: row.id,
					label: row.label,
					field: "image" as const,
				})),
				...gallery.map((row) => ({
					site: "unclet" as const,
					section: "unclet.showcase" as const,
					recordId: row.id,
					label: row.label,
					field: "gallery" as const,
				})),
			];
		},
	});
}
