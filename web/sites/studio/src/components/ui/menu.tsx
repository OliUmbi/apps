import { Menu } from "@base-ui/react/menu";
import { Check } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import {
	overlayCollisionPadding,
	overlayItemClass,
	overlayOffset,
	overlayPopupClass,
	overlayPositionerClass,
} from "./overlay";

/*
 * The only dropdown. `row` is the full-width sidebar trigger (site switcher)
 * so the rail keeps its height whether or not the menu is open; `compact` is
 * the top-bar account trigger. Single-choice menus use the RadioGroup /
 * RadioItem parts so the selected option is announced as such.
 */

export function MenuRoot({ children }: { children: ReactNode }) {
	return <Menu.Root>{children}</Menu.Root>;
}

const triggerVariants = {
	row: "flex min-h-16 w-full items-center gap-2 border border-transparent px-4 py-2 text-left transition-colors hover:bg-surface data-popup-open:bg-surface",
	compact:
		"inline-flex min-h-11 items-center gap-2 rounded-sm px-2 text-left text-sm text-fg transition-colors hover:bg-bg-subtle data-popup-open:bg-bg-subtle",
} as const;

export function MenuTrigger({
	variant = "row",
	className,
	children,
	...props
}: ComponentProps<typeof Menu.Trigger> & {
	variant?: keyof typeof triggerVariants;
}) {
	return (
		<Menu.Trigger
			className={[triggerVariants[variant], className ?? ""].join(" ")}
			{...props}
		>
			{children}
		</Menu.Trigger>
	);
}

export function MenuPanel({
	align = "start",
	children,
}: {
	align?: "start" | "end";
	children: ReactNode;
}) {
	return (
		<Menu.Portal>
			<Menu.Positioner
				className={overlayPositionerClass}
				sideOffset={overlayOffset}
				align={align}
				collisionPadding={overlayCollisionPadding}
			>
				<Menu.Popup
					className={`${overlayPopupClass} max-h-80 w-64 overflow-y-auto p-1`}
				>
					{children}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	);
}

export function MenuItem({
	children,
	className,
	...props
}: ComponentProps<typeof Menu.Item>) {
	return (
		<Menu.Item
			className={[overlayItemClass, className ?? ""].join(" ")}
			{...props}
		>
			{children}
		</Menu.Item>
	);
}

export function MenuSeparator() {
	return <Menu.Separator className="my-1 h-px bg-line" />;
}

export function MenuRadioGroup({
	children,
	...props
}: ComponentProps<typeof Menu.RadioGroup> & { children: ReactNode }) {
	return <Menu.RadioGroup {...props}>{children}</Menu.RadioGroup>;
}

export function MenuRadioItem({
	children,
	...props
}: ComponentProps<typeof Menu.RadioItem> & { children: ReactNode }) {
	return (
		<Menu.RadioItem
			className="grid min-h-11 cursor-pointer grid-cols-[1rem_minmax(0,1fr)] items-center gap-3 rounded-sm px-3 text-left text-sm text-fg data-highlighted:bg-fg data-highlighted:text-bg data-disabled:cursor-not-allowed data-disabled:opacity-40"
			{...props}
		>
			<Menu.RadioItemIndicator className="col-start-1">
				<Check size={15} aria-hidden="true" />
			</Menu.RadioItemIndicator>
			<span className="col-start-2 truncate">{children}</span>
		</Menu.RadioItem>
	);
}
