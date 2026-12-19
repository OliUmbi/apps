import type { ComponentProps, ElementType, ReactNode } from "react";

/*
 * List chrome shared by the account, message and attempt lists. Rows sit on
 * the base canvas in a hairline-separated stack: a top/bottom frame around
 * square rows, not a card. Row heights are floors, not fixes, and only colours
 * change on hover or state, so nothing in the stack ever moves.
 */

export function ListShell({
	as: Tag = "div",
	children,
}: {
	as?: ElementType;
	children: ReactNode;
}) {
	return (
		<Tag className="grid gap-px overflow-hidden border-y border-line bg-line">
			{children}
		</Tag>
	);
}

const rowClasses = {
	trailing:
		"grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 bg-bg px-4 py-4 text-left transition-colors enabled:hover:bg-surface max-md:grid-cols-[auto_minmax(0,1fr)]",
	bare: "grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-4 bg-bg px-4 py-4 text-left transition-colors enabled:hover:bg-surface",
} as const;

function RowContent({
	leading,
	trailing,
	children,
}: {
	leading: ReactNode;
	trailing?: ReactNode;
	children: ReactNode;
}) {
	return (
		<>
			{leading}
			<div className="grid min-w-0 gap-1">{children}</div>
			{trailing ? (
				<div className="flex items-center gap-4 max-md:col-start-2 max-md:justify-self-start">
					{trailing}
				</div>
			) : null}
		</>
	);
}

export function ListRow({
	leading,
	trailing,
	children,
	...props
}: ComponentProps<"button"> & {
	leading: ReactNode;
	trailing?: ReactNode;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			className={`min-h-11 ${trailing ? rowClasses.trailing : rowClasses.bare}`}
			{...props}
		>
			<RowContent leading={leading} trailing={trailing}>
				{children}
			</RowContent>
		</button>
	);
}

export function StaticListRow(props: {
	leading: ReactNode;
	trailing?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div
			className={`min-h-11 ${props.trailing ? rowClasses.trailing : rowClasses.bare}`}
		>
			<RowContent {...props} />
		</div>
	);
}

/*
 * The trailing column of a row: a right-aligned main line over a smaller detail
 * line, so counts and timestamps line up down the list.
 */
export function ListMeta({
	children,
	detail,
}: {
	children: ReactNode;
	detail?: ReactNode;
}) {
	return (
		<div className="grid justify-items-end gap-1 font-mono text-2xs uppercase tracking-label text-fg-muted">
			{children}
			{detail ? (
				<span className="normal-case tracking-normal">{detail}</span>
			) : null}
		</div>
	);
}

export function Avatar({ children }: { children: ReactNode }) {
	return (
		<div className="grid size-10 shrink-0 place-items-center rounded-sm border border-line-control bg-surface text-sm font-semibold text-fg-muted">
			{children}
		</div>
	);
}
