import type { SiteId } from "@oliumbi/contracts";
import { m } from "@oliumbi/i18n/messages";
import {
	useInfiniteQuery,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, ImageIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { listAssets, uploadAsset } from "../../server/assets.functions";
import { Alert } from "../ui/alert";
import { Button } from "../ui/button";
import { DialogPanel, DialogRoot, DialogTrigger } from "../ui/dialog";
import { FieldLabel, FieldMessage, FieldRoot } from "../ui/field";
import { FileInput } from "../ui/file-input";
import { ImageChoice } from "../ui/image-choice";
import { ImageThumbnail } from "./display";

export function ImageField({
	site,
	value,
	onChange,
	onPendingChange,
	nullable = false,
	label = m.image(),
}: {
	site: SiteId;
	value: string | null;
	onChange: (value: string | null) => void;
	onPendingChange: (pending: boolean) => void;
	nullable?: boolean;
	label?: string;
}) {
	const cache = useQueryClient();
	const list = useServerFn(listAssets);
	const upload = useServerFn(uploadAsset);
	const triggerId = useId();
	const [open, setOpen] = useState(false);
	const bodyRef = useRef<HTMLDivElement>(null);
	const sentinelRef = useRef<HTMLDivElement>(null);
	const query = useInfiniteQuery({
		queryKey: ["assets", site, "images"],
		// A content form may carry several image fields; the list is only needed
		// once the picker is open.
		enabled: open,
		initialPageParam: 0,
		queryFn: ({ pageParam }) =>
			list({
				data: { site, kind: "images", page: pageParam, size: 30, search: "" },
			}),
		getNextPageParam: (page) => page.nextPage,
	});
	const images = query.data?.pages.flatMap((page) => page.items) ?? [];
	const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;
	const creation = useMutation({
		mutationFn: (file: File) => {
			onPendingChange(true);
			const data = new FormData();
			data.set("site", site);
			data.set("kind", "images");
			// An image uploaded from a content record is immediately used on the
			// public page; requiring a second publish step in the Images view made
			// the public URL 404 in the meantime.
			data.set("visible", "true");
			data.set("file", file);
			return upload({ data });
		},
		onSuccess: async (result) => {
			onChange("image" in result ? result.image.id : result.id);
			await cache.invalidateQueries({ queryKey: ["assets", site, "images"] });
		},
		onSettled: () => onPendingChange(false),
	});

	// A grid with a load-more button is still a lot of clicks with hundreds of
	// images. The sentinel pulls the next page as the body scrolls near its end;
	// the button stays for keyboard users and when the observer is unavailable.
	useEffect(() => {
		if (!open || !hasNextPage) return;
		const root = bodyRef.current;
		const target = sentinelRef.current;
		if (!root || !target) return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (
					entries.some((entry) => entry.isIntersecting) &&
					!isFetchingNextPage
				) {
					void fetchNextPage();
				}
			},
			{ root, rootMargin: "240px" },
		);
		observer.observe(target);
		return () => observer.disconnect();
	}, [open, hasNextPage, isFetchingNextPage, fetchNextPage]);

	const select = (next: string | null) => {
		onChange(next);
		setOpen(false);
	};

	return (
		<FieldRoot name="imageId">
			<FieldLabel htmlFor={triggerId}>{label}</FieldLabel>
			<DialogRoot open={open} onOpenChange={setOpen}>
				<DialogTrigger id={triggerId} variant="card">
					<ImageThumbnail site={site} id={value} placeholder size="lg" />
					<span className="grid min-w-0 flex-1 gap-0.5">
						<span className="text-sm font-medium text-fg">
							{value ? m.studio_image_change() : m.studio_image_choose()}
						</span>
						<span
							className={
								value
									? "truncate font-mono text-[0.7rem] text-fg-subtle"
									: "text-xs text-fg-subtle"
							}
							title={value ?? undefined}
						>
							{value ?? m.studio_image_none_selected()}
						</span>
					</span>
					<ChevronDown
						size={16}
						className="shrink-0 text-fg-subtle transition-transform group-data-popup-open:rotate-180"
						aria-hidden="true"
					/>
				</DialogTrigger>
				<DialogPanel
					title={m.studio_image_choose()}
					description={m.studio_image_choose_description()}
					bodyRef={bodyRef}
					footer={
						<div className="flex flex-wrap items-center justify-between gap-2">
							<FileInput
								variant="compact"
								label={m.studio_upload_image_here()}
								accept="image/jpeg,image/png"
								disabled={creation.isPending}
								onSelect={(file) => creation.mutate(file)}
							/>
							<div className="flex items-center gap-2">
								{nullable ? (
									<Button
										type="button"
										size="sm"
										variant="secondary"
										onClick={() => select(null)}
									>
										{m.studio_no_selection()}
									</Button>
								) : null}
								<Button
									type="button"
									size="sm"
									variant="ghost"
									onClick={() => setOpen(false)}
								>
									{m.close()}
								</Button>
							</div>
						</div>
					}
				>
					{creation.isError ? (
						<Alert tone="error">{m.error_generic()}</Alert>
					) : null}
					{query.isPending ? (
						<p
							role="status"
							className="py-10 text-center text-sm text-fg-muted"
						>
							{m.loading()}
						</p>
					) : null}
					{query.isError ? (
						<Alert tone="error">{m.error_generic()}</Alert>
					) : null}
					{!query.isPending && !query.isError && images.length === 0 ? (
						<div className="grid place-items-center gap-2 py-16 text-center">
							<ImageIcon
								size={22}
								className="text-fg-subtle"
								aria-hidden="true"
							/>
							<p className="text-sm text-fg-muted">{m.studio_image_empty()}</p>
						</div>
					) : null}
					<ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
						{images.map((image) => (
							<li key={image.id}>
								<ImageChoice
									site={site}
									id={image.id}
									selected={image.id === value}
									onSelect={() => select(image.id)}
								/>
							</li>
						))}
					</ul>
					<div ref={sentinelRef} aria-hidden="true" />
					{hasNextPage ? (
						<div className="mt-4 flex justify-center">
							<Button
								type="button"
								size="sm"
								variant="secondary"
								disabled={isFetchingNextPage}
								onClick={() => void fetchNextPage()}
							>
								{isFetchingNextPage ? m.loading() : m.load_more()}
							</Button>
						</div>
					) : null}
				</DialogPanel>
			</DialogRoot>
			<FieldMessage hint={m.studio_image_upload_public_hint()} />
		</FieldRoot>
	);
}
