import {
	fetchPublicImageAlts,
	imageAlt,
} from "@oliumbi/assets/public-image.server";
import { pageSchema, slugSchema } from "@oliumbi/contracts";
import { createPublicRepository } from "@oliumbi/jublawoma-data";
import type { Story } from "@oliumbi/jublawoma-data/content/story";
import type { StoryImage } from "@oliumbi/jublawoma-data/content/story-image";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ContentImage, PublicStory, StorySummary } from "../model/content";
import { database } from "../server/database.server";
import { imageFromId } from "./images";

function storySummaryFromRecord(
	record: Story,
	alts: ReadonlyMap<string, string>,
): StorySummary {
	return {
		id: record.id,
		slug: record.slug,
		title: record.title,
		description: record.description,
		publishedOn: record.publishedOn,
		image: record.imageId
			? imageFromId(
					record.imageId,
					imageAlt(alts, record.imageId, record.title),
				)
			: null,
	};
}
function storyFromRecord(
	record: Story,
	images: StoryImage[],
	alts: ReadonlyMap<string, string>,
): PublicStory {
	const summary = storySummaryFromRecord(record, alts);
	// One gallery entry per image: an image attached twice would otherwise yield
	// duplicate React keys and two identical tiles (J-18).
	const attached = new Set<string>();
	const gallery: ContentImage[] = [];
	for (const image of images) {
		if (attached.has(image.imageId)) continue;
		attached.add(image.imageId);
		gallery.push(imageFromId(image.imageId, image.description));
	}
	const cover = summary.image ?? gallery[0] ?? null;
	return {
		...summary,
		body: record.body,
		author: record.author,
		image: cover,
		gallery: gallery.filter((image) => image.id !== cover?.id),
	};
}

export const getStory = createServerFn({ method: "GET" })
	.validator(z.object({ slug: slugSchema }))
	.handler(async ({ data }) => {
		const result = await createPublicRepository(database.db).findStory(
			data.slug,
		);
		if (!result) return null;
		const alts = await fetchPublicImageAlts([result.story.imageId]);
		return storyFromRecord(result.story, result.images, alts);
	});
export const getStoryPage = createServerFn({ method: "GET" })
	.validator(z.object({ page: pageSchema.shape.page }))
	.handler(async ({ data }) => {
		const page = await createPublicRepository(database.db).listStories(
			data.page,
		);
		const alts = await fetchPublicImageAlts(
			page.items.map((item) => item.imageId),
		);
		return {
			...page,
			items: page.items.map((item) => storySummaryFromRecord(item, alts)),
		};
	});
