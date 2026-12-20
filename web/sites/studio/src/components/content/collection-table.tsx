import { m } from "@oliumbi/i18n/messages";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { recordLabel } from "../../model/record-label";
import { Button } from "../ui/button";

export interface ContentColumn<Row> {
	id: string;
	heading: string;
	render: (record: Row) => ReactNode;
}

const headClass =
	"h-11 px-4 text-left font-mono text-2xs font-medium uppercase tracking-label text-fg-muted";
const cellClass = "border-t border-line px-4 py-3 text-fg-muted align-middle";

function cellText(content: ReactNode) {
	return typeof content === "number" ? (
		<span className="font-mono tabular-nums">{content}</span>
	) : (
		content
	);
}

/*
 * Data table on desktop, stacked rows on small screens (the table never
 * scrolls sideways on phones). The first non-image column becomes the row
 * title on small screens; remaining columns are labelled by their headings.
 * Numeric cells right-align in mono with tabular figures.
 */
export function CollectionTable<Row>({
	rows,
	columns,
	rowKey,
	onOpen,
}: {
	rows: Row[];
	columns: readonly ContentColumn<Row>[];
	rowKey: (record: Row) => string;
	onOpen: (record: Row) => void;
}) {
	const labelOf = (record: Row) => recordLabel(record) ?? rowKey(record);

	return (
		<>
			<div className="hidden overflow-x-auto border-y border-line md:block">
				<table className="w-full min-w-3xl border-collapse text-left text-sm">
					<thead>
						<tr className="border-b border-line-strong">
							{columns.map((column) => (
								<th key={column.id} scope="col" className={headClass}>
									{column.heading}
								</th>
							))}
							<th scope="col" className={`${headClass} text-right`}>
								<span className="sr-only">{m.studio_record_actions()}</span>
							</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((record) => (
							<tr
								key={rowKey(record)}
								className="border-t border-line hover:bg-surface"
							>
								{columns.map((column) => {
									const content = column.render(record);
									const numeric = typeof content === "number";
									return (
										<td
											key={column.id}
											className={`${cellClass} max-w-sm whitespace-normal ${numeric ? "text-right" : ""}`}
										>
											{cellText(content)}
										</td>
									);
								})}
								<td className={`${cellClass} text-right`}>
									<Button
										variant="link"
										size="sm"
										aria-label={`${m.studio_open_record()}: ${labelOf(record)}`}
										onClick={() => onOpen(record)}
									>
										{m.studio_open_record()}
										<ArrowRight size={15} aria-hidden="true" />
									</Button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<div className="grid border-t border-line md:hidden">
				{rows.map((record) => {
					const cells = columns.map((column) => ({
						column,
						content: column.render(record),
					}));
					const primaryIndex = Math.max(
						0,
						cells.findIndex((cell) => cell.column.id !== "imageId"),
					);
					const primary = cells[primaryIndex];
					const rest = cells.filter((_, index) => index !== primaryIndex);
					return (
						<article
							key={rowKey(record)}
							className="grid gap-4 border-b border-line py-5"
						>
							<div className="flex items-start justify-between gap-4">
								<p className="min-w-0 break-words text-base font-semibold tracking-title text-fg">
									{cellText(primary?.content)}
								</p>
								<Button
									variant="link"
									size="sm"
									aria-label={`${m.studio_open_record()}: ${labelOf(record)}`}
									onClick={() => onOpen(record)}
								>
									{m.studio_open_record()}
									<ArrowRight size={15} aria-hidden="true" />
								</Button>
							</div>
							{rest.length ? (
								<dl className="grid grid-cols-2 gap-x-4 gap-y-3">
									{rest.map(({ column, content }) => (
										<div key={column.id} className="grid content-start gap-1">
											<dt className="font-mono text-2xs font-medium uppercase tracking-label text-fg-muted">
												{column.heading}
											</dt>
											<dd className="min-w-0 break-words text-sm text-fg-muted">
												{cellText(content)}
											</dd>
										</div>
									))}
								</dl>
							) : null}
						</article>
					);
				})}
			</div>
		</>
	);
}
