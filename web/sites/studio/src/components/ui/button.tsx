import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentProps, ReactNode } from "react";

/*
 * The only button in the app. Variants follow design.oliumbi: Signal is the
 * single primary action per view, Default (secondary) inverts on hover, Ghost
 * is quiet, and Danger is a destructive Default button in danger color.
 */

const variants = {
	primary:
		"border-accent bg-accent text-accent-fg enabled:hover:border-accent-hover enabled:hover:bg-accent-hover disabled:border-line-control disabled:bg-surface disabled:text-fg-muted disabled:opacity-100",
	secondary:
		"border-line-control bg-transparent text-fg enabled:hover:border-fg enabled:hover:bg-fg enabled:hover:text-bg disabled:opacity-40",
	ghost:
		"border-transparent bg-transparent text-fg-muted enabled:hover:bg-bg-subtle enabled:hover:text-fg disabled:opacity-40",
	link: "border-transparent bg-transparent px-0 text-accent-text enabled:hover:underline disabled:opacity-40",
	danger:
		"border-danger bg-transparent text-danger enabled:hover:bg-danger-subtle disabled:opacity-40",
} as const;

const sizes = {
	sm: "min-h-11 px-3 text-sm",
	md: "min-h-11 px-5 text-sm",
} as const;

export function Button({
	variant = "secondary",
	size = "md",
	className,
	...props
}: ComponentProps<typeof BaseButton> & {
	variant?: keyof typeof variants;
	size?: keyof typeof sizes;
}) {
	return (
		<BaseButton
			className={[
				"inline-flex shrink-0 items-center justify-center gap-2 rounded-sm border font-medium",
				"[transition:color,background-color,border-color_var(--duration-fast)_var(--ease-out)]",
				"enabled:active:translate-y-px enabled:active:opacity-(--opacity-active) disabled:cursor-not-allowed",
				variants[variant],
				sizes[size],
				className ?? "",
			].join(" ")}
			{...props}
		/>
	);
}

/*
 * Square 44px icon control. The label is required because the button carries
 * no visible text.
 */
export function IconButton({
	label,
	className,
	children,
	...props
}: ComponentProps<typeof BaseButton> & {
	label: string;
	children: ReactNode;
}) {
	return (
		<BaseButton
			aria-label={label}
			className={[
				"inline-flex size-11 shrink-0 items-center justify-center rounded-sm",
				"text-fg-muted [transition:color,background-color_var(--duration-fast)_var(--ease-out)]",
				"enabled:hover:bg-bg-subtle enabled:hover:text-fg",
				"enabled:active:translate-y-px enabled:active:opacity-(--opacity-active) disabled:cursor-not-allowed disabled:opacity-40",
				className ?? "",
			].join(" ")}
			{...props}
		>
			{children}
		</BaseButton>
	);
}
