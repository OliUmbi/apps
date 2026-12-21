import {
	AppError,
	idSchema,
	mapErrors,
	pageSchema,
	siteSchema,
	slugSchema,
} from "@oliumbi/contracts";
import { createImageUsageRepository as jublawomaImageUsage } from "@oliumbi/jublawoma-data/asset-usage";
import { createDocumentSlotRepository } from "@oliumbi/jublawoma-data/document-slot";
import { createImageUsageRepository as uncletImageUsage } from "@oliumbi/unclet-data/asset-usage";
import { createImageUsageRepository as zelglihofImageUsage } from "@oliumbi/zelglihof-data/asset-usage";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { AssetUsageEntry } from "../model/asset-usage";
import { assets } from "./assets.server";
import { recordAudit } from "./audit.server";
import { database } from "./database.server";
import { studioAuthorization } from "./studio-authorization";

const assetInput = z.object({
	site: siteSchema,
	kind: z.enum(["images", "documents"]),
});
const listAssetInput = assetInput.extend(pageSchema.shape);
const visibilityInput = assetInput.extend({
	id: idSchema,
	visible: z.boolean(),
});
const deleteAssetInput = assetInput.extend({ id: idSchema });

async function loadAssetUsage(
	site: z.infer<typeof siteSchema>,
	kind: "images" | "documents",
	id: string,
): Promise<AssetUsageEntry[]> {
	if (kind === "images") {
		if (site === "jublawoma") return jublawomaImageUsage(database.db).list(id);
		if (site === "unclet") return uncletImageUsage(database.db).list(id);
		if (site === "zelglihof") return zelglihofImageUsage(database.db).list(id);
		return [];
	}
	const slots = await createDocumentSlotRepository(database.db).listByDocument(
		id,
	);
	return slots.map((slot) => ({
		site: "jublawoma" as const,
		section: "documents",
		recordId: null,
		label: slot.key,
		field: "document_slot" as const,
	}));
}

export const getAssetUsage = createServerFn({ method: "GET" })
	.middleware([studioAuthorization(assetSite)])
	.validator(deleteAssetInput)
	.handler(async ({ data }) => loadAssetUsage(data.site, data.kind, data.id));
const imageInput = assetInput.extend({
	kind: z.literal("images"),
	id: idSchema,
});
const imageAltInput = imageInput.extend({
	alt: z.string().trim().max(300),
});

// The site middleware reads site and kind from either JSON or FormData.
function assetSite(data: unknown) {
	const parsed = assetInput.safeParse(
		data instanceof FormData ? Object.fromEntries(data) : data,
	);
	if (!parsed.success)
		throw new AppError("validation", "Site and asset kind are required");
	return parsed.data.site;
}

export const listAssets = createServerFn({ method: "GET" })
	.middleware([studioAuthorization(assetSite)])
	.validator(listAssetInput)
	.handler(async ({ data }) => {
		return assets[data.kind].list(data.site, data.page, data.size, {
			search: data.kind === "images" ? data.search : undefined,
		});
	});
export const setAssetVisibility = createServerFn({ method: "POST" })
	.middleware([studioAuthorization(assetSite)])
	.validator(visibilityInput)
	.handler(async ({ data, context }) => {
		await assets[data.kind].visibility(data.site, data.id, data.visible);
		await recordAudit(context.actor, {
			site: data.site,
			action: "asset.visibility",
			entity: data.kind === "images" ? "image" : "document",
			entityId: data.id,
			summary: data.visible ? "public" : "private",
		});
	});
export const deleteAsset = createServerFn({ method: "POST" })
	.middleware([studioAuthorization(assetSite)])
	.validator(deleteAssetInput)
	.handler(async ({ data, context }) => {
		const usage = await loadAssetUsage(data.site, data.kind, data.id);
		if (usage.length > 0)
			throw new AppError("conflict", "Asset is still in use");
		await assets[data.kind].delete(data.site, data.id);
		await recordAudit(context.actor, {
			site: data.site,
			action: "asset.delete",
			entity: data.kind === "images" ? "image" : "document",
			entityId: data.id,
		});
	});
export const uploadAsset = createServerFn({ method: "POST" })
	.middleware([studioAuthorization(assetSite)])
	.validator((input: unknown) => input as FormData)
	.handler(async ({ data }) =>
		// One boundary: the handler-level schema reads leave typed as validation
		// verdicts, never as raw ZodErrors across the server-function boundary.
		mapErrors(async () => {
			const input = assetInput.parse(Object.fromEntries(data));
			const file = data.get("file");
			if (!(file instanceof File))
				throw new AppError("validation", "File required");
			const slug =
				input.kind === "documents"
					? slugSchema.parse(data.get("slug"))
					: undefined;
			const alt =
				input.kind === "images"
					? z
							.string()
							.trim()
							.max(300)
							.parse(data.get("alt") ?? "")
					: undefined;
			return assets[input.kind].upload(input.site, file, {
				visible: data.get("visible") === "true",
				slug,
				alt,
			});
		}),
	);

export const getImageAsset = createServerFn({ method: "GET" })
	.middleware([studioAuthorization(assetSite)])
	.validator(imageInput)
	.handler(async ({ data }) => {
		return (await assets.images.get(data.site, data.id)).image;
	});

export const updateImageAlt = createServerFn({ method: "POST" })
	.middleware([studioAuthorization(assetSite)])
	.validator(imageAltInput)
	.handler(async ({ data }) => {
		return assets.images.alt(data.site, data.id, data.alt);
	});
