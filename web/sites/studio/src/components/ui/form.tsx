import { Fieldset } from "@base-ui/react/fieldset";
import { Form as BaseForm } from "@base-ui/react/form";
import type { ComponentProps, ReactNode } from "react";

/*
 * The detail and edit screen layout: fields down one column, actions in a rail
 * beside them.
 *
 * Fields are deliberately one per row. A two column grid makes the reading
 * order zig-zag across rows and pairs fields by position rather than meaning.
 * The rail is sticky so the actions stay reachable at the bottom of a long
 * record, and on a narrow screen it stacks underneath instead.
 */

export function Form({ children, ...props }: ComponentProps<typeof BaseForm>) {
	return (
		<BaseForm
			className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-16"
			{...props}
		>
			{children}
		</BaseForm>
	);
}

export function FormFields({
	disabled,
	children,
}: {
	disabled?: boolean;
	children: ReactNode;
}) {
	return (
		<Fieldset.Root
			disabled={disabled}
			className="grid w-full min-w-0 flex-1 content-start gap-5 py-2"
		>
			{children}
		</Fieldset.Root>
	);
}

export function FormActions({ children }: { children: ReactNode }) {
	return (
		<aside className="grid w-full content-start gap-3 lg:sticky lg:top-24 lg:w-64">
			{children}
		</aside>
	);
}
