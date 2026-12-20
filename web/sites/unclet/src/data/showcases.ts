import {
	fetchPublicImageAlts,
	imageAlt,
} from "@oliumbi/assets/public-image.server";
import { publicImageUrl } from "@oliumbi/assets/urls";
import { pageSchema, slugSchema } from "@oliumbi/contracts";
import { createPublicRepository } from "@oliumbi/unclet-data";
import type { Showcase } from "@oliumbi/unclet-data/content/showcase";
import type { ShowcaseImage } from "@oliumbi/unclet-data/content/showcase-image";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type {
	ContentImage,
	PublicShowcase,
	ShowcaseSummary,
} from "../model/content";
import { database } from "../server/database.server";

// The list query's own summary row (excerpt included): derived from the
// repository's return type because the payload type is package-internal.
type ShowcaseListRecord = Awaited<
	ReturnType<ReturnType<typeof createPublicRepository>["listShowcases"]>
>["items"][number];

function imageFromId(id: string, alt: string): ContentImage {
	return { id, src: publicImageUrl(id), alt };
}

function showcaseSummaryFromRecord(
	record: ShowcaseListRecord,
	alts: ReadonlyMap<string, string>,
): ShowcaseSummary {
	return {
		id: record.id,
		slug: record.slug,
		title: record.title,
		excerpt: record.excerpt,
		location: record.location,
		guestCount: record.guestCount,
		image: record.imageId
			? imageFromId(
					record.imageId,
					imageAlt(alts, record.imageId, record.title),
				)
			: null,
	};
}

function showcaseFromRecord(
	record: Showcase,
	images: ShowcaseImage[],
	alts: ReadonlyMap<string, string>,
): PublicShowcase {
	return {
		id: record.id,
		slug: record.slug,
		title: record.title,
		body: record.body ?? "",
		location: record.location,
		guestCount: record.guestCount,
		image: record.imageId
			? imageFromId(
					record.imageId,
					imageAlt(alts, record.imageId, record.title),
				)
			: null,
		publishedOn: record.publishedOn,
		gallery: images
			.filter((image) => image.imageId !== record.imageId)
			.map((image) => imageFromId(image.imageId, image.description)),
	};
}

export const getShowcasePage = createServerFn({ method: "GET" })
	.validator(z.object({ page: pageSchema.shape.page }))
	.handler(async ({ data }) => {
		const page = await createPublicRepository(database.db).listShowcases(
			data.page,
		);
		const alts = await fetchPublicImageAlts(
			page.items.map((item) => item.imageId),
		);
		return {
			...page,
			items: page.items.map((item) => showcaseSummaryFromRecord(item, alts)),
		};
	});
export const getShowcase = createServerFn({ method: "GET" })
	.validator(z.object({ slug: slugSchema }))
	.handler(async ({ data }) => {
		const result = await createPublicRepository(database.db).findShowcase(
			data.slug,
		);
		if (!result) return null;
		const alts = await fetchPublicImageAlts([result.showcase.imageId]);
		return showcaseFromRecord(result.showcase, result.images, alts);
	});
