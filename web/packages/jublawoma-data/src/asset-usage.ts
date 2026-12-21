import { guardRepository } from "@oliumbi/contracts";
import type { DatabaseExecutor } from "@oliumbi/database";
import { eq } from "drizzle-orm";
import { event, member, promotion, story, storyImage } from "./schema";

export interface ImageUsage {
	site: "jublawoma";
	section:
		| "jublawoma.promotion"
		| "jublawoma.story"
		| "jublawoma.event"
		| "jublawoma.member";
	recordId: string;
	label: string;
	field: "image" | "gallery";
}

export function createImageUsageRepository(db: DatabaseExecutor) {
	return guardRepository({
		async list(imageId: string): Promise<ImageUsage[]> {
			const [promotions, stories, storyImages, events, members] =
				await Promise.all([
					db
						.select({ id: promotion.id, label: promotion.title })
						.from(promotion)
						.where(eq(promotion.imageId, imageId)),
					db
						.select({ id: story.id, label: story.title })
						.from(story)
						.where(eq(story.imageId, imageId)),
					db
						.select({ id: story.id, label: story.title })
						.from(storyImage)
						.innerJoin(story, eq(storyImage.storyId, story.id))
						.where(eq(storyImage.imageId, imageId)),
					db
						.select({ id: event.id, label: event.name })
						.from(event)
						.where(eq(event.imageId, imageId)),
					db
						.select({ id: member.id, label: member.name })
						.from(member)
						.where(eq(member.imageId, imageId)),
				]);
			return [
				...promotions.map((row) => ({
					site: "jublawoma" as const,
					section: "jublawoma.promotion" as const,
					recordId: row.id,
					label: row.label,
					field: "image" as const,
				})),
				...stories.map((row) => ({
					site: "jublawoma" as const,
					section: "jublawoma.story" as const,
					recordId: row.id,
					label: row.label,
					field: "image" as const,
				})),
				...storyImages.map((row) => ({
					site: "jublawoma" as const,
					section: "jublawoma.story" as const,
					recordId: row.id,
					label: row.label,
					field: "gallery" as const,
				})),
				...events.map((row) => ({
					site: "jublawoma" as const,
					section: "jublawoma.event" as const,
					recordId: row.id,
					label: row.label,
					field: "image" as const,
				})),
				...members.map((row) => ({
					site: "jublawoma" as const,
					section: "jublawoma.member" as const,
					recordId: row.id,
					label: row.label,
					field: "image" as const,
				})),
			];
		},
	});
}
