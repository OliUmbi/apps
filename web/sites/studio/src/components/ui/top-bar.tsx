import type { ReactNode } from "react";
import { Kicker } from "./text";

/* A single-line context bar preserves vertical space for the actual workspace. */
export function TopBar({
	leading,
	label,
	title,
	trailing,
}: {
	leading?: ReactNode;
	label: ReactNode;
	title: ReactNode;
	trailing?: ReactNode;
}) {
	return (
		<header className="sticky top-0 z-[var(--z-sticky)] flex h-16 items-center gap-3 border-b border-line bg-bg px-4 md:px-8">
			{leading}
			<div className="flex min-w-0 items-baseline gap-2.5">
				<span className="min-w-0 shrink truncate">
					<Kicker>{label}</Kicker>
				</span>
				<span className="shrink-0 text-fg-subtle" aria-hidden="true">
					/
				</span>
				<span className="min-w-0 truncate text-sm font-medium text-fg">
					{title}
				</span>
			</div>
			{trailing ? (
				<div className="ml-auto flex shrink-0 items-center gap-2">
					{trailing}
				</div>
			) : null}
		</header>
	);
}
