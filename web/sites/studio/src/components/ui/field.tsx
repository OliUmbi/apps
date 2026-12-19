import { Field } from "@base-ui/react/field";
import type { ComponentProps, ReactNode } from "react";

/*
 * The shape of every editable row: label above, control, then a message slot
 * that is always the same height so validation never shifts what is below it.
 * Labels are mono, uppercase and tracked; boundaries use the opaque
 * --line-control token so they clear 3:1 on every surface.
 *
 * `controlClass` is exported because a select trigger is a different component
 * from a text control but must look identical; sharing the string is what keeps
 * them from drifting.
 */

export const controlClass =
	"min-h-11 w-full rounded-sm border border-line-control bg-bg px-3 py-2 text-sm font-normal tracking-normal text-fg placeholder:text-fg-subtle transition-colors hover:border-fg-muted focus:border-accent focus:outline-2 focus:outline-offset-2 focus:outline-focus aria-invalid:border-danger data-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-40";

export function FieldRoot({
	children,
	...props
}: ComponentProps<typeof Field.Root>) {
	return (
		<Field.Root
			className="grid content-start items-start gap-2 text-sm"
			{...props}
		>
			{children}
		</Field.Root>
	);
}

export function FieldLabel({
	children,
	...props
}: ComponentProps<typeof Field.Label>) {
	return (
		<Field.Label
			className="font-mono text-xs font-medium uppercase tracking-label text-fg-muted"
			{...props}
		>
			{children}
		</Field.Label>
	);
}

export function FieldControl({
	className,
	...props
}: ComponentProps<typeof Field.Control>) {
	return (
		<Field.Control
			{...props}
			className={(state) =>
				[
					controlClass,
					typeof className === "function"
						? className(state)
						: (className ?? ""),
				].join(" ")
			}
		/>
	);
}

/*
 * A plain input with the same control shape. Use this instead of `FieldControl`
 * when the caller must own the element's `id`: Base UI's Field.Control generates
 * its own, which silently breaks an explicit label association.
 */
export function FieldInput({ className, ...props }: ComponentProps<"input">) {
	return (
		<input className={[controlClass, className ?? ""].join(" ")} {...props} />
	);
}

export function FieldMessage({ hint }: { hint?: ReactNode }) {
	return (
		<div className="min-h-4">
			<Field.Error className="flex items-start gap-1.5 text-xs text-danger" />
			{hint ? <p className="text-xs text-fg-muted">{hint}</p> : null}
		</div>
	);
}
