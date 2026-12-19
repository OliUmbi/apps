import { Check } from "lucide-react";

/*
 * One image in a picker grid. The thumbnail carries the recognition, the short
 * id is the handle shown in the assets view and the full id stays available to
 * assistive tech and on hover.
 */
export function ImageChoice({
	site,
	id,
	selected,
	onSelect,
}: {
	site: string;
	id: string;
	selected: boolean;
	onSelect: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={id}
			aria-pressed={selected}
			title={id}
			onClick={onSelect}
			className="group grid min-w-0 gap-1.5 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
		>
			<span
				className={[
					"relative block aspect-4/3 overflow-hidden rounded-sm border bg-bg",
					"transition-colors",
					selected
						? "border-fg"
						: "border-line-control group-hover:border-fg-muted",
				].join(" ")}
			>
				<img
					src={`/api/assets/${encodeURIComponent(id)}?site=${encodeURIComponent(site)}&size=sm`}
					alt=""
					loading="lazy"
					className="h-full w-full object-cover"
				/>
				<span
					className="absolute inset-0 bg-transparent transition-colors group-hover:bg-bg/20"
					aria-hidden="true"
				/>
				{selected ? (
					<span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-sm bg-fg text-bg">
						<Check size={14} strokeWidth={2.5} aria-hidden="true" />
					</span>
				) : null}
			</span>
			<span className="truncate font-mono text-2xs text-fg-muted">
				{id.slice(0, 8)}
			</span>
		</button>
	);
}
