import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Body, Kicker, Title } from "./text";

/*
 * A titled group of fields, built on the base layer: a strong top rule, a
 * hairline under the header and space carry the group — no surrounding card.
 * `className` exists so a section can take layout placement (a grid column, a
 * span) from its view without the view touching its appearance.
 */
export function Panel({
	kicker,
	title,
	description,
	icon: Icon,
	aside,
	className,
	children,
}: {
	kicker?: ReactNode;
	title: string;
	description?: ReactNode;
	icon?: LucideIcon;
	aside?: ReactNode;
	className?: string;
	children: ReactNode;
}) {
	return (
		<section
			className={["border-t-2 border-line-strong pt-5", className ?? ""].join(
				" ",
			)}
		>
			<header className="flex items-start gap-3 border-b border-line pb-4">
				{Icon ? (
					<Icon
						size={18}
						className="mt-0.5 shrink-0 text-fg-muted"
						aria-hidden="true"
					/>
				) : null}
				<div className="grid gap-1.5">
					{kicker ? <Kicker>{kicker}</Kicker> : null}
					<Title as="h2" size="sm">
						{title}
					</Title>
					{description ? <Body>{description}</Body> : null}
				</div>
				{aside ? <div className="ml-auto shrink-0">{aside}</div> : null}
			</header>
			<div className="pt-5">{children}</div>
		</section>
	);
}
