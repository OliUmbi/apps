import { metaClass } from "./text";

/*
 * Shared table geometry. Every data table in Studio uses the same frame,
 * head row, cell rhythm and column inset: content aligns with the page edge
 * and columns are separated by a 16px right gutter, never cell padding.
 */

export const tableFrameClass = "min-w-0 overflow-x-auto border-y border-line";

export const tableClass = "w-full border-collapse text-left text-sm";

export const tableHeadRowClass = "border-b border-line-strong";

export const tableHeadCellClass = `h-11 pr-4 text-left align-middle last:pr-0 ${metaClass} text-fg-muted`;

export const tableCellClass =
	"border-t border-line py-3 pr-4 align-middle text-sm text-fg-muted last:pr-0";

export const tableNumberClass =
	"text-right font-mono tabular-nums text-fg-muted";
