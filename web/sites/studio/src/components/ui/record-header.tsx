import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./button";
import { Body, Kicker, Title } from "./text";

/*
 * The header of a record workspace (create, detail, read-only detail). A
 * visible back control sits above the collection kicker and the record's own
 * title, so the editor always says what is being changed instead of repeating
 * the collection list header. Actions stay in the form rail; this header only
 * orients and provides the exit.
 */
export function RecordHeader({
	backLabel,
	onBack,
	kicker,
	title,
	description,
	aside,
}: {
	backLabel?: string;
	onBack?: () => void;
	kicker: string;
	title: string;
	description?: ReactNode;
	aside?: ReactNode;
}) {
	return (
		<header className="grid gap-4 border-b border-line pb-5">
			{onBack && backLabel ? (
				<Button variant="ghost" size="sm" className="w-fit" onClick={onBack}>
					<ArrowLeft size={16} aria-hidden="true" />
					{backLabel}
				</Button>
			) : null}
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div className="grid min-w-0 max-w-measure gap-2">
					<Kicker>{kicker}</Kicker>
					<Title as="h1" size="lg">
						<span className="break-words">{title}</span>
					</Title>
					{description ? <Body>{description}</Body> : null}
				</div>
				{aside ? <div className="shrink-0">{aside}</div> : null}
			</div>
		</header>
	);
}
