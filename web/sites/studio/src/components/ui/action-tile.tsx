import type { ReactNode } from "react";

/*
 * Large secondary action peer of a picker trigger: dashed boundary, icon plus
 * title and one supporting line. Used for opening upload flows next to the
 * library picker; it never carries Signal.
 */
export function ActionTile({
	icon,
	label,
	hint,
	disabled,
	onClick,
}: {
	icon?: ReactNode;
	label: string;
	hint?: string;
	disabled?: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			disabled={disabled}
			onClick={onClick}
			className={[
				"grid min-h-20 w-full content-center gap-0.5 rounded-md px-4 py-3 text-left",
				"border border-dashed border-line-control bg-transparent transition-colors",
				"enabled:hover:border-fg-muted enabled:hover:bg-surface",
				"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
				"disabled:cursor-not-allowed disabled:opacity-40",
			].join(" ")}
		>
			<span className="flex items-center gap-2 text-sm font-medium text-fg">
				{icon}
				{label}
			</span>
			{hint ? <span className="text-xs text-fg-muted">{hint}</span> : null}
		</button>
	);
}
