import { Button } from "@base-ui/react/button";
import type { ComponentProps, ReactNode } from "react";

const tones = {
	neutral: "",
	danger: "text-danger",
} as const;

const states = {
	idle: "border-line-control bg-transparent enabled:hover:border-fg-muted",
	selectedNeutral: "border-fg bg-fg text-bg",
	selectedDanger: "border-danger bg-danger-subtle text-danger",
} as const;

export function FilterChip({
	tone = "neutral",
	selected = false,
	children,
	...props
}: ComponentProps<typeof Button> & {
	tone?: keyof typeof tones;
	selected?: boolean;
	children: ReactNode;
}) {
	const selectedState =
		tone === "danger" ? states.selectedDanger : states.selectedNeutral;
	return (
		<Button
			{...props}
			aria-pressed={selected}
			className={[
				"inline-flex min-h-11 items-center rounded-sm border px-4 py-2 text-left font-mono text-2xs font-medium uppercase tracking-label transition-colors",
				tones[tone],
				selected ? selectedState : states.idle,
			].join(" ")}
		>
			{children}
		</Button>
	);
}
