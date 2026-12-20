import type { AssetImage } from "@oliumbi/assets";
import type { SiteId } from "@oliumbi/contracts";
import { m } from "@oliumbi/i18n/messages";
import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImageIcon, Images, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
	getImageAsset,
	listAssets,
	updateImageAlt,
} from "../../server/assets.functions";
import { ImageUploadDialog } from "../assets/image-upload-dialog";
import { ActionTile } from "../ui/action-tile";
import { Alert } from "../ui/alert";
import { Button } from "../ui/button";
import { DialogPanel, DialogRoot, DialogTrigger } from "../ui/dialog";
import { EmptyState } from "../ui/empty-state";
import { FieldLabel, FieldMessage, FieldRoot } from "../ui/field";
import { ImageChoice } from "../ui/image-choice";
import { InlineFeedback } from "../ui/inline-feedback";
import { LoadingState } from "../ui/loading";
import { TextField } from "../ui/text-field";
import { ImageThumbnail } from "./display";

function ImageAltField({ site, imageId }: { site: SiteId; imageId: string }) {
	const get = useServerFn(getImageAsset);
	const query = useQuery({
		queryKey: ["image-asset", site, imageId],
		queryFn: () => get({ data: { site, kind: "images", id: imageId } }),
	});
	if (query.isPending || query.isError) {
		return (
			<div className="grid">
				<TextField
					name="image-alt-loading"
					label={m.studio_image_alt_label()}
					hint={query.isError ? m.error_generic() : m.studio_image_alt_hint()}
					value=""
					disabled
				/>
				<InlineFeedback />
			</div>
		);
	}
	return (
		<ImageAltEditor
			key={imageId}
			site={site}
			imageId={imageId}
			initialAlt={query.data.alt}
		/>
	);
}

function ImageAltEditor({
	site,
	imageId,
	initialAlt,
}: {
	site: SiteId;
	imageId: string;
	initialAlt: string;
}) {
	const cache = useQueryClient();
	const update = useServerFn(updateImageAlt);
	const [alt, setAlt] = useState(initialAlt);
	const [dirty, setDirty] = useState(false);
	const mutation = useMutation({
		mutationFn: (value: string) =>
			update({ data: { site, kind: "images", id: imageId, alt: value } }),
		onSuccess: async (updated) => {
			setAlt(updated.alt);
			setDirty(false);
			cache.setQueryData(["image-asset", site, imageId], updated);
			await cache.invalidateQueries({ queryKey: ["assets", site, "images"] });
		},
	});
	const commit = () => {
		if (!dirty || mutation.isPending) return;
		const trimmed = alt.trim().replace(/\s+/g, " ");
		if (trimmed === initialAlt.trim()) {
			setAlt(initialAlt);
			setDirty(false);
			return;
		}
		mutation.mutate(trimmed);
	};
	const status = mutation.isError
		? { tone: "danger" as const, text: m.studio_image_alt_save_error() }
		: dirty
			? { tone: "muted" as const, text: "" }
			: mutation.isSuccess
				? { tone: "success" as const, text: m.studio_image_alt_saved() }
				: !alt.trim()
					? { tone: "muted" as const, text: m.studio_image_alt_missing() }
					: { tone: "muted" as const, text: "" };
	return (
		<div className="grid">
			<TextField
				name="image-alt"
				label={m.studio_image_alt_label()}
				hint={m.studio_image_alt_hint()}
				value={alt}
				maxLength={300}
				disabled={mutation.isPending}
				onChange={(event) => {
					setAlt(event.target.value);
					setDirty(true);
					if (mutation.isError || mutation.isSuccess) mutation.reset();
				}}
				onBlur={commit}
				onKeyDown={(event) => {
					if (event.key === "Enter") {
						event.preventDefault();
						commit();
						event.currentTarget.blur();
					}
				}}
			/>
			<InlineFeedback tone={status.tone}>{status.text}</InlineFeedback>
		</div>
	);
}

export function ImageField({
	site,
	value,
	onChange,
	onPendingChange,
	nullable = false,
	label = m.image(),
	altMode = "asset",
}: {
	site: SiteId;
	value: string | null;
	onChange: (value: string | null) => void;
	onPendingChange: (pending: boolean) => void;
	nullable?: boolean;
	label?: string;
	altMode?: "asset" | "none";
}) {
	const cache = useQueryClient();
	const list = useServerFn(listAssets);
	const triggerId = useId();
	const [open, setOpen] = useState(false);
	const [uploadOpen, setUploadOpen] = useState(false);
	const [search, setSearch] = useState("");
	const [term, setTerm] = useState("");
	const bodyRef = useRef<HTMLDivElement>(null);
	const sentinelRef = useRef<HTMLDivElement>(null);
	const query = useInfiniteQuery({
		queryKey: ["assets", site, "images", "picker", term],
		// A content form may carry several image fields; the list is only needed
		// once the picker is open.
		enabled: open,
		initialPageParam: 0,
		queryFn: ({ pageParam }) =>
			list({
				data: {
					site,
					kind: "images",
					page: pageParam,
					size: 30,
					search: term,
				},
			}),
		getNextPageParam: (page) => page.nextPage,
	});
	const images = (query.data?.pages ?? []).flatMap(
		(page) => page.items as unknown as AssetImage[],
	);
	const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;

	useEffect(() => {
		const timer = setTimeout(() => setTerm(search.trim()), 200);
		return () => clearTimeout(timer);
	}, [search]);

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
			<div className="grid gap-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
				<ImageThumbnail site={site} id={value} placeholder size="lg" />
				<div className="grid gap-3 sm:grid-cols-2">
					<DialogRoot
						open={open}
						onOpenChange={(next) => {
							setOpen(next);
							if (!next) {
								setSearch("");
								setTerm("");
							}
						}}
					>
						<DialogTrigger id={triggerId} variant="tile">
							<span className="flex items-center gap-2 text-sm font-medium text-fg">
								<Images
									size={15}
									className="text-fg-muted"
									aria-hidden="true"
								/>
								{value ? m.studio_image_change() : m.studio_image_choose()}
							</span>
							<span className="text-xs text-fg-muted">
								{m.studio_image_select_hint()}
							</span>
						</DialogTrigger>
						<DialogPanel
							title={m.studio_image_choose()}
							description={m.studio_image_choose_description()}
							bodyRef={bodyRef}
							footer={
								<div className="flex items-center justify-end gap-2">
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
							}
						>
							<div className="grid gap-4">
								<TextField
									name="image-search"
									label={m.studio_image_search_label()}
									placeholder={m.studio_image_search_placeholder()}
									value={search}
									onChange={(event) => setSearch(event.target.value)}
								/>
								{query.isPending ? <LoadingState rows={2} /> : null}
								{query.isError ? (
									<Alert tone="error">
										<span>{m.error_generic()}</span>
										<Button
											type="button"
											size="sm"
											onClick={() => void query.refetch()}
										>
											{m.retry()}
										</Button>
									</Alert>
								) : null}
								{!query.isPending && !query.isError && images.length === 0 ? (
									term ? (
										<EmptyState title={m.studio_image_search_empty()} />
									) : (
										<div className="grid place-items-center gap-2 py-16 text-center">
											<ImageIcon
												size={22}
												className="text-fg-muted"
												aria-hidden="true"
											/>
											<p className="text-sm text-fg-muted">
												{m.studio_image_empty()}
											</p>
										</div>
									)
								) : null}
								<ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
									{images.map((image) => (
										<li key={image.id}>
											<ImageChoice
												site={site}
												id={image.id}
												alt={image.alt}
												selected={image.id === value}
												onSelect={() => select(image.id)}
											/>
										</li>
									))}
								</ul>
								<div ref={sentinelRef} aria-hidden="true" />
								{hasNextPage ? (
									<div className="mt-1 flex justify-center">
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
							</div>
						</DialogPanel>
					</DialogRoot>
					<ActionTile
						icon={
							<Upload size={15} className="text-fg-muted" aria-hidden="true" />
						}
						label={m.studio_upload_image_here()}
						hint={m.studio_image_upload_hint()}
						onClick={() => setUploadOpen(true)}
					/>
				</div>
			</div>
			{altMode === "asset" && value ? (
				<ImageAltField site={site} imageId={value} />
			) : null}
			<ImageUploadDialog
				open={uploadOpen}
				onOpenChange={setUploadOpen}
				site={site}
				defaultVisible
				collectAlt={altMode === "asset"}
				onPendingChange={onPendingChange}
				onUploaded={async (image) => {
					cache.setQueryData(["image-asset", site, image.id], image);
					onChange(image.id);
					await cache.invalidateQueries({
						queryKey: ["assets", site, "images"],
					});
				}}
			/>
			<FieldMessage hint={m.studio_image_upload_public_hint()} />
		</FieldRoot>
	);
}
