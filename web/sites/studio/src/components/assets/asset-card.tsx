import type { AssetDocument, AssetImage } from "@oliumbi/assets";
import type { SiteId } from "@oliumbi/contracts";
import { m } from "@oliumbi/i18n/messages";
import { Button } from "../ui/button";
import { Body } from "../ui/text";

export function AssetCard({
	asset,
	site,
	kind,
	visibilityPending,
	onToggleVisibility,
	onDelete,
}: {
	asset: AssetImage | AssetDocument;
	site: SiteId;
	kind: "images" | "documents";
	visibilityPending: boolean;
	onToggleVisibility: () => void;
	onDelete: () => void;
}) {
	return (
		<article className="flex flex-wrap items-center justify-between gap-5 border-t border-line py-5">
			<div>
				{kind === "images" && (
					<img
						src={`/api/assets/${asset.id}?site=${site}`}
						alt={asset.id}
						loading="lazy"
						className="mb-3 h-32 w-48 rounded-sm border border-line object-cover"
					/>
				)}
				{"filename" in asset ? (
					<a
						className="text-fg underline decoration-line-control underline-offset-4 hover:decoration-fg"
						href={`/api/assets/${asset.id}?site=${site}&kind=documents`}
						target="_blank"
						rel="noopener"
					>
						{asset.filename}
					</a>
				) : (
					<p>{asset.id}</p>
				)}
				<Body>
					{asset.visible ? m.visibility_public() : m.studio_asset_private()}
				</Body>
			</div>
			<div className="flex flex-wrap gap-2">
				<Button
					variant="secondary"
					disabled={visibilityPending}
					onClick={onToggleVisibility}
				>
					{asset.visible ? m.studio_asset_hide() : m.publish()}
				</Button>
				<Button variant="danger" onClick={onDelete}>
					{m.delete_record()}
				</Button>
			</div>
		</article>
	);
}
