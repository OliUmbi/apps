import { Menu } from "@base-ui/react/menu";
import type { ComponentProps, ReactNode } from "react";

/*
 * The only dropdown. The trigger is a full-width slot so the sidebar row keeps
 * its height whether or not the menu is open.
 */

export function MenuRoot({ children }: { children: ReactNode }) {
	return <Menu.Root>{children}</Menu.Root>;
}

export function MenuTrigger({
	children,
	...props
}: ComponentProps<typeof Menu.Trigger>) {
	return (
		<Menu.Trigger
			className="flex min-h-16 w-full items-center gap-2 border border-transparent px-4 py-2 text-left transition-colors hover:bg-surface data-popup-open:bg-surface"
			{...props}
		>
			{children}
		</Menu.Trigger>
	);
}

export function MenuPanel({ children }: { children: ReactNode }) {
	return (
		<Menu.Portal>
			<Menu.Positioner className="z-[var(--z-modal)]" sideOffset={6}>
				<Menu.Popup className="overlay-reveal w-60 rounded-md border border-line-strong bg-surface-raised p-1 text-fg">
					{children}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	);
}

export function MenuItem({
	children,
	...props
}: ComponentProps<typeof Menu.Item>) {
	return (
		<Menu.Item
			className="flex min-h-11 cursor-pointer items-center gap-2 rounded-sm px-3 text-sm text-fg data-highlighted:bg-fg data-highlighted:text-bg"
			{...props}
		>
			{children}
		</Menu.Item>
	);
}
