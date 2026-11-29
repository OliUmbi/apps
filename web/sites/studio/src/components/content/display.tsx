import { m } from "@oliumbi/i18n/messages";
import { ImageIcon } from "lucide-react";

export function displayStatus(value: string) {
	const labels: Record<string, () => string> = {
		new: m.studio_status_new,
		"in-progress": m.studio_status_in_progress,
		completed: m.studio_status_completed,
		cancelled: m.studio_status_cancelled,
		draft: m.studio_status_draft,
		queued: m.studio_status_queued,
		pending: m.studio_status_pending,
		active: m.studio_status_active,
		unsubscribed: m.studio_status_unsubscribed,
	};
	return labels[value]?.() ?? value;
}

export function ImageThumbnail({
	site,
	id,
	placeholder = false,
}: {
	site: string;
	id: string | null;
	placeholder?: boolean;
}) {
	if (!id) {
		return placeholder ? (
			<span className="grid h-11 w-16 place-items-center rounded-control border border-line-subtle bg-layer-1 text-fg-subtle">
				<ImageIcon size={16} aria-hidden="true" />
			</span>
		) : null;
	}
	return (
		<img
			src={`/api/assets/${encodeURIComponent(id)}?site=${encodeURIComponent(site)}&size=xs`}
			alt=""
			loading="lazy"
			className="block h-11 w-16 rounded-control object-cover"
		/>
	);
}
