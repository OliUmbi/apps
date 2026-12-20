import {
	fetchPublicImageAlts,
	imageAlt,
} from "@oliumbi/assets/public-image.server";
import { publicImageUrl } from "@oliumbi/assets/urls";
import { pageSchema, slugSchema } from "@oliumbi/contracts";
import { createPublicRepository } from "@oliumbi/zelglihof-data";
import type { Article } from "@oliumbi/zelglihof-data/content/article";
import type { ArticleImage } from "@oliumbi/zelglihof-data/content/article-image";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Update, UpdateSummary } from "../model/content";
import { formatArticleDate } from "../model/dates";
import { database } from "../server/database.server";

function updateSummaryFromRecord(
	record: Article,
	alts: ReadonlyMap<string, string>,
): UpdateSummary {
	return {
		id: record.id,
		slug: record.slug,
		title: record.title,
		description: record.description,
		image: record.imageId ? publicImageUrl(record.imageId) : "",
		imageAlt: imageAlt(alts, record.imageId),
		date: record.publishedOn ? formatArticleDate(record.publishedOn) : "",
		dateIso: record.publishedOn ?? "",
	};
}

function updateFromRecord(
	record: Article,
	images: ArticleImage[],
	alts: ReadonlyMap<string, string>,
): Update {
	return {
		...updateSummaryFromRecord(record, alts),
		body: record.body,
		images: images.map((image) => ({
			id: image.imageId,
			src: publicImageUrl(image.imageId),
			description: image.description,
		})),
	};
}

const pageInput = z.object({
	page: pageSchema.shape.page,
	size: pageSchema.shape.size.optional(),
});

export const getUpdatePage = createServerFn({ method: "GET" })
	.validator(pageInput)
	.handler(async ({ data }) => {
		const page = await createPublicRepository(database.db).listArticles(
			data.page,
			data.size,
		);
		const alts = await fetchPublicImageAlts(
			page.items.map((item) => item.imageId),
		);
		return {
			...page,
			items: page.items.map((item) => updateSummaryFromRecord(item, alts)),
		};
	});
export const getUpdate = createServerFn({ method: "GET" })
	.validator(z.object({ slug: slugSchema }))
	.handler(async ({ data }) => {
		const result = await createPublicRepository(database.db).findArticle(
			data.slug,
		);
		if (!result) return null;
		const alts = await fetchPublicImageAlts([result.article.imageId]);
		return updateFromRecord(result.article, result.images, alts);
	});
