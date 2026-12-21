import { guardRepository } from "@oliumbi/contracts";
import type { DatabaseExecutor } from "@oliumbi/database";
import { eq } from "drizzle-orm";
import {
	article,
	articleImage,
	product,
	productVariant,
	promotion,
} from "./schema";

export interface ImageUsage {
	site: "zelglihof";
	section: "zelglihof.promotion" | "zelglihof.article" | "zelglihof.product";
	recordId: string;
	label: string;
	field: "image" | "gallery";
}

export function createImageUsageRepository(db: DatabaseExecutor) {
	return guardRepository({
		async list(imageId: string): Promise<ImageUsage[]> {
			const [promotions, articles, articleImages, products, variants] =
				await Promise.all([
					db
						.select({ id: promotion.id, label: promotion.title })
						.from(promotion)
						.where(eq(promotion.imageId, imageId)),
					db
						.select({ id: article.id, label: article.title })
						.from(article)
						.where(eq(article.imageId, imageId)),
					db
						.select({ id: article.id, label: article.title })
						.from(articleImage)
						.innerJoin(article, eq(articleImage.articleId, article.id))
						.where(eq(articleImage.imageId, imageId)),
					db
						.select({ id: product.id, label: product.name })
						.from(product)
						.where(eq(product.imageId, imageId)),
					db
						.select({
							id: product.id,
							label: productVariant.name,
						})
						.from(productVariant)
						.innerJoin(product, eq(productVariant.productId, product.id))
						.where(eq(productVariant.imageId, imageId)),
				]);
			return [
				...promotions.map((row) => ({
					site: "zelglihof" as const,
					section: "zelglihof.promotion" as const,
					recordId: row.id,
					label: row.label,
					field: "image" as const,
				})),
				...articles.map((row) => ({
					site: "zelglihof" as const,
					section: "zelglihof.article" as const,
					recordId: row.id,
					label: row.label,
					field: "image" as const,
				})),
				...articleImages.map((row) => ({
					site: "zelglihof" as const,
					section: "zelglihof.article" as const,
					recordId: row.id,
					label: row.label,
					field: "gallery" as const,
				})),
				...products.map((row) => ({
					site: "zelglihof" as const,
					section: "zelglihof.product" as const,
					recordId: row.id,
					label: row.label,
					field: "image" as const,
				})),
				...variants.map((row) => ({
					site: "zelglihof" as const,
					section: "zelglihof.product" as const,
					recordId: row.id,
					label: row.label,
					field: "image" as const,
				})),
			];
		},
	});
}
