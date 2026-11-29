/*
 * File picker. The real input is hidden but still focusable, and the label
 * carries the focus ring so keyboard users see where they are. `compact` is the
 * inline action used next to a dialog's other buttons.
 */

export function FileInput({
	label,
	accept,
	disabled,
	onSelect,
	variant = "field",
}: {
	label: string;
	accept?: string;
	disabled?: boolean;
	onSelect: (file: File) => void;
	variant?: "field" | "compact";
}) {
	const className =
		variant === "compact"
			? [
					"inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-control px-3 text-xs font-medium text-fg-muted",
					"border border-line-control bg-layer-1 transition-colors hover:border-fg-subtle hover:text-fg",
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
			<span>{label}</span>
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
