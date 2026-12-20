import {
	fetchPublicImageAlts,
	imageAlt,
} from "@oliumbi/assets/public-image.server";
import { publicImageUrl } from "@oliumbi/assets/urls";
import { idSchema, pageSchema } from "@oliumbi/contracts";
import { createPublicRepository } from "@oliumbi/zelglihof-data";
import type {
	AvailableProduct,
	AvailableVariant,
} from "@oliumbi/zelglihof-data/reservation.service";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Product, ProductSummary } from "../model/content";
import { database } from "../server/database.server";

function productSummaryFromRecord(
	record: AvailableProduct,
	alts: ReadonlyMap<string, string>,
): ProductSummary {
	return {
		id: record.id,
		name: record.name,
		description: record.description,
		image: record.imageId ? publicImageUrl(record.imageId) : "",
		imageAlt: imageAlt(alts, record.imageId),
		availability: record.availability,
		reservationOpen: record.availability.state === "reservation-open",
	};
}

function productFromRecord(
	record: AvailableProduct,
	variants: AvailableVariant[],
	alts: ReadonlyMap<string, string>,
): Product {
	return {
		...productSummaryFromRecord(record, alts),
		body: record.body,
		variants: variants.map((variant) => ({
			id: variant.id,
			name: variant.name,
			price: variant.price,
			description: variant.description ?? "",
			image: variant.imageId ? publicImageUrl(variant.imageId) : "",
			imageAlt: imageAlt(alts, variant.imageId),
			stock: variant.stock,
		})),
	};
}

const pageInput = z.object({
	page: pageSchema.shape.page,
	size: pageSchema.shape.size.optional(),
});

export const getProductPage = createServerFn({ method: "GET" })
	.validator(pageInput)
	.handler(async ({ data }) => {
		const page = await createPublicRepository(database.db).listProducts(
			data.page,
			data.size,
		);
		const alts = await fetchPublicImageAlts(
			page.items.map((item) => item.imageId),
		);
		return {
			...page,
			items: page.items.map((item) => productSummaryFromRecord(item, alts)),
		};
	});
export const getProduct = createServerFn({ method: "GET" })
	.validator(z.object({ id: idSchema }))
	.handler(async ({ data }) => {
		const result = await createPublicRepository(database.db).findProduct(
			data.id,
		);
		if (!result) return null;
		const alts = await fetchPublicImageAlts([
			result.product.imageId,
			...result.variants.map((variant) => variant.imageId),
		]);
		return productFromRecord(result.product, result.variants, alts);
	});
