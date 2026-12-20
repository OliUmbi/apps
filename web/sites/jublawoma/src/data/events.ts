import {
	fetchPublicImageAlts,
	imageAlt,
} from "@oliumbi/assets/public-image.server";
import { pageSchema } from "@oliumbi/contracts";
import { createPublicRepository } from "@oliumbi/jublawoma-data";
import type { Event } from "@oliumbi/jublawoma-data/content/event";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { PublicEvent } from "../model/content";
import { database } from "../server/database.server";
import { imageFromId } from "./images";

function eventFromRecord(
	record: Event,
	alts: ReadonlyMap<string, string>,
): PublicEvent {
	return {
		id: record.id,
		title: record.name,
		startsOn: record.startsOn,
		endsOn: record.endsOn,
		location: record.location,
		image: record.imageId
			? imageFromId(record.imageId, imageAlt(alts, record.imageId, record.name))
			: null,
	};
}
export const getNextEvent = createServerFn({ method: "GET" }).handler(
	async () => {
		const event = await createPublicRepository(database.db).nextEvent();
		if (!event) return null;
		const alts = await fetchPublicImageAlts([event.imageId]);
		return eventFromRecord(event, alts);
	},
);
export const getEventPage = createServerFn({ method: "GET" })
	.validator(z.object({ page: pageSchema.shape.page }))
	.handler(async ({ data }) => {
		const page = await createPublicRepository(database.db).listEvents(
			data.page,
		);
		const alts = await fetchPublicImageAlts(
			page.items.map((item) => item.imageId),
		);
		return {
			...page,
			items: page.items.map((item) => eventFromRecord(item, alts)),
		};
	});
