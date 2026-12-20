import { m } from "@oliumbi/i18n/messages";
import { Fragment, type ReactNode } from "react";

export interface TopBarCrumb {
	label: string;
	onClick?: () => void;
	current?: boolean;
}

/* A single-line context bar preserves vertical space for the actual workspace.
 * Its inner row uses the same max width and horizontal gutter as `main`, so
 * the breadcrumb and the page header always share the left grid line. The
 * trail is interactive: ancestors navigate to their destination, the current
 * item is marked with aria-current. The root crumb hides below sm when there
 * are more crumbs, keeping parent and current readable on phones. */
export function TopBar({
	leading,
	crumbs,
	trailing,
}: {
	leading?: ReactNode;
	crumbs: TopBarCrumb[];
	trailing?: ReactNode;
}) {
	return (
		<header className="sticky top-0 z-[var(--z-sticky)] border-b border-line bg-bg">
			<div className="mx-auto flex h-16 w-full max-w-[90rem] items-center gap-3 px-4 md:px-8">
				{leading}
				<nav
					aria-label={m.studio_breadcrumb()}
					className="flex min-w-0 items-center gap-1.5"
				>
					{crumbs.map((crumb, index) => {
						const hideRootOnMobile = index === 0 && crumbs.length > 1;
						const hideSeparatorOnMobile = index === 1 && crumbs.length > 1;
						const label = <span className="truncate">{crumb.label}</span>;
						return (
							<Fragment key={`${crumb.label}:${index}`}>
								{index > 0 ? (
									<span
										aria-hidden="true"
										className={[
											"shrink-0 text-fg-subtle",
											hideSeparatorOnMobile ? "hidden sm:inline" : "",
										].join(" ")}
									>
										/
									</span>
								) : null}
								{crumb.current ? (
									<span
										aria-current="page"
										className="min-w-0 truncate text-sm font-medium text-fg"
									>
										{crumb.label}
									</span>
								) : crumb.onClick ? (
									<button
										type="button"
										onClick={crumb.onClick}
										className={[
											"min-w-0 max-w-[12rem] rounded-sm px-1 text-sm text-fg-muted transition-colors hover:text-fg",
											hideRootOnMobile
												? "hidden sm:inline-flex"
												: "inline-flex",
											"min-h-11 items-center",
										].join(" ")}
									>
										{label}
									</button>
								) : (
									<span
										className={[
											"min-w-0 truncate text-sm text-fg-muted",
											hideRootOnMobile ? "hidden sm:inline" : "",
										].join(" ")}
									>
										{crumb.label}
									</span>
								)}
							</Fragment>
						);
					})}
				</nav>
				{trailing ? (
					<div className="ml-auto flex shrink-0 items-center gap-1">
						{trailing}
					</div>
				) : null}
			</div>
		</header>
	);
}
