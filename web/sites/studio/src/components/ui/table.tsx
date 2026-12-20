import { metaClass } from "./text";

/*
 * Shared table geometry. Every data table in Studio uses the same frame, head
 * row, cell rhythm and column inset: content aligns with the page edge and
 * columns are separated by a 16px right gutter, never cell padding. The scroll
 * wrapper bleeds into the page gutter so hoverable rows get horizontal padding
 * while their text stays on the page edge.
 */

export const tableFrameClass = "border-y border-line";

export const tableScrollClass = "-mx-4 overflow-x-auto px-4";

export const tableClass =
	"-ml-4 w-[calc(100%+2rem)] border-collapse text-left text-sm";

export const tableHeadRowClass = "border-b border-line-strong";

export const tableHeadCellClass = `h-11 pl-0 pr-4 text-left align-middle first:pl-4 last:pr-4 ${metaClass} text-fg-muted`;

export const tableCellClass =
	"border-t border-line py-3 pl-0 pr-4 align-middle text-sm text-fg-muted first:pl-4 last:pr-4";

export const tableNumberClass =
	"text-right font-mono tabular-nums text-fg-muted";
