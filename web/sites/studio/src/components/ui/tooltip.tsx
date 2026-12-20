import { Tooltip } from "@base-ui/react/tooltip";
import type { ReactNode } from "react";

/* Shared tooltip provider and surface. Icon-only controls carry both an
 * accessible name (aria-label) and a visible tooltip, per the icon rule. */
export const TooltipProvider = Tooltip.Provider;

export function TooltipContent({ children }: { children: ReactNode }) {
	return (
		<Tooltip.Portal>
			<Tooltip.Positioner sideOffset={8} className="z-[var(--z-tooltip)]">
				<Tooltip.Popup className="rounded-sm border border-line-strong bg-surface-raised px-2.5 py-1.5 text-xs leading-4 text-fg">
					{children}
				</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	);
}
