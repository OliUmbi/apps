import type { SiteId } from "@oliumbi/contracts";
import {
	createHttpClient,
	pagedSchema,
	type ServiceOptions,
} from "@oliumbi/http-client";
import type { z } from "zod";
import { documentSchema, imageDetailSchema, imageSchema } from "./schemas";
import type { ImageVariantSize } from "./sizes";

export type * from "./types";

export interface AssetListOptions {
	visible?: boolean;
	search?: string;
}

export function createAssetsClient(options: Omit<ServiceOptions, "name">) {
	const http = createHttpClient({ ...options, name: "Assets" });

	function resource<T, Detail>(
		kind: string,
		schema: z.ZodType<T>,
		detail: z.ZodType<Detail>,
	) {
		const url = (
			site: SiteId,
			suffix = "",
			query: Record<string, string> = {},
		) =>
			`/internal/${kind}${suffix}?${new URLSearchParams({ site, ...query })}`;
		return {
			list: (
				site: SiteId,
				page = 0,
				size = 30,
				listOptions: AssetListOptions = {},
			) => {
				const search = listOptions.search?.trim();
				return http.json(
					url(site, "", {
						page: String(page),
						size: String(size),
						...(listOptions.visible === undefined
							? {}
							: { visible: String(listOptions.visible) }),
						...(search ? { search } : {}),
					}),
					pagedSchema(schema),
				);
			},
			get: (site: SiteId, id: string) =>
				http.json(url(site, `/${encodeURIComponent(id)}`), detail),
			content: (site: SiteId, id: string, size: ImageVariantSize = "xl") =>
				http.request(url(site, `/${encodeURIComponent(id)}/content`, { size })),
			async upload(
				site: SiteId,
				file: File,
				metadata: { visible: boolean; slug?: string; alt?: string },
			) {
				const body = new FormData();
				body.set(
					"metadata",
					new Blob([JSON.stringify(metadata)], { type: "application/json" }),
				);
				body.set("file", file);
				return http.json(url(site), detail, { method: "POST", body });
			},
			visibility: (site: SiteId, id: string, visible: boolean) =>
				http.json(url(site, `/${encodeURIComponent(id)}/visibility`), schema, {
					method: "PATCH",
					body: JSON.stringify({ visible }),
				}),
			alt: (site: SiteId, id: string, alt: string) =>
				http.json(url(site, `/${encodeURIComponent(id)}`), schema, {
					method: "PATCH",
					body: JSON.stringify({ alt }),
				}),
			delete: (site: SiteId, id: string) =>
				http.empty(url(site, `/${encodeURIComponent(id)}`), {
					method: "DELETE",
				}),
		};
	}

	return {
		images: resource("images", imageSchema, imageDetailSchema),
		documents: resource("documents", documentSchema, documentSchema),
	};
}
