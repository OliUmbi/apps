import type { ReactNode } from "react";

/*
 * File picker. The real input is hidden but still focusable, and the label
 * carries the focus ring so keyboard users see where they are.
 *
 * `field` is the full-width row used by upload forms; `tile` is the large peer
 * of a picker action.
 */

export function FileInput({
	label,
	hint,
	icon,
	accept,
	disabled,
	onSelect,
	variant = "field",
}: {
	label: string;
	hint?: string;
	icon?: ReactNode;
	accept?: string;
	disabled?: boolean;
	onSelect: (file: File) => void;
	variant?: "field" | "tile";
}) {
	const className =
		variant === "tile"
			? [
					"grid min-h-20 cursor-pointer content-center gap-0.5 rounded-panel px-4 py-3 text-left",
					"border border-dashed border-line-control bg-layer-1 transition-colors",
					"hover:border-fg-subtle hover:bg-layer-2",
					"focus-within:border-interactive focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-interactive",
					disabled ? "cursor-not-allowed opacity-50" : "",
				].join(" ")
			: [
					"flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-control",
					"border border-dashed border-line-control bg-layer-1 px-3 text-sm text-fg-subtle",
					"transition-colors hover:border-fg-subtle hover:text-fg-muted",
					"focus-within:border-interactive focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-interactive",
					disabled ? "cursor-not-allowed opacity-50" : "",
				].join(" ");

	return (
		<label className={className}>
			{variant === "tile" ? (
				<>
					<span className="flex items-center gap-2 text-sm font-medium text-fg">
						{icon}
						{label}
					</span>
					{hint ? <span className="text-xs text-fg-subtle">{hint}</span> : null}
				</>
			) : (
				<span>{label}</span>
			)}
			<input
				type="file"
				accept={accept}
				disabled={disabled}
				className="sr-only"
				onChange={(event) => {
					const file = event.target.files?.[0];
					if (file) onSelect(file);
					event.target.value = "";
				}}
			/>
		</label>
	);
}
