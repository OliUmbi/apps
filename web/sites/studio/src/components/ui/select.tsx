import { Select } from "@base-ui/react/select";
import type { ComponentProps, ReactNode } from "react";
import { controlClass } from "./field";

/*
 * The only dropdown-with-selection. Its trigger reuses the text control shape
 * so an editable row looks the same whichever control fills it.
 *
 * `label` is the text the trigger shows when this item is chosen; `prefix` is
 * optional decoration such as a thumbnail.
 */

export function SelectRoot({
	children,
	...props
}: ComponentProps<typeof Select.Root>) {
	return <Select.Root {...props}>{children}</Select.Root>;
}

export function SelectTrigger({
	children,
	...props
}: ComponentProps<typeof Select.Trigger>) {
	return (
		<Select.Trigger
			className={`${controlClass} flex items-center gap-3 text-left data-popup-open:border-accent`}
			{...props}
		>
			{children}
		</Select.Trigger>
	);
}

export function SelectValue(props: ComponentProps<typeof Select.Value>) {
	return <Select.Value {...props} />;
}

export function SelectPanel({ children }: { children: ReactNode }) {
	return (
		<Select.Portal>
			<Select.Positioner className="z-[var(--z-modal)]" sideOffset={6}>
				<Select.Popup className="overlay-reveal max-h-80 min-w-60 overflow-y-auto rounded-md border border-line-strong bg-surface-raised p-1 text-fg">
					{children}
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	);
}

type SelectItemProps = Omit<
	ComponentProps<typeof Select.Item>,
	"children" | "label" | "prefix"
>;

export function SelectItem({
	label,
	prefix,
	...props
}: SelectItemProps & {
	label: ReactNode;
	prefix?: ReactNode;
}) {
	return (
		<Select.Item
			className="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-3 py-2 text-sm text-fg data-highlighted:bg-fg data-highlighted:text-bg"
			{...props}
		>
			{prefix}
			<Select.ItemText>{label}</Select.ItemText>
		</Select.Item>
	);
}
