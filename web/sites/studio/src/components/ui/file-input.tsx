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
					"grid min-h-20 cursor-pointer content-center gap-0.5 rounded-md px-4 py-3 text-left",
					"border border-dashed border-line-control bg-transparent transition-colors",
					"hover:border-fg-muted hover:bg-surface",
					"focus-within:border-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus",
					disabled ? "cursor-not-allowed opacity-40" : "",
				].join(" ")
			: [
					"flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-sm",
					"border border-line-control bg-bg px-3 py-2 text-sm text-fg",
					"transition-colors hover:border-fg-muted",
					"focus-within:border-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus",
					disabled ? "cursor-not-allowed opacity-40" : "",
				].join(" ");

	return (
		<label className={className}>
			{variant === "tile" ? (
				<>
					<span className="flex items-center gap-2 text-sm font-medium text-fg">
						{icon}
						{label}
					</span>
					{hint ? <span className="text-xs text-fg-muted">{hint}</span> : null}
				</>
			) : (
				<span className="grid min-w-0 gap-0.5">
					<span className="flex items-center gap-2">
						{icon}
						{label}
					</span>
					{hint ? (
						<span className="truncate text-xs font-normal text-fg-muted">
							{hint}
						</span>
					) : null}
				</span>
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
