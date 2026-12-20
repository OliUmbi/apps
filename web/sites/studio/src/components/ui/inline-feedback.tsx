import type { ReactNode } from "react";

const tones = {
	muted: "text-fg-muted",
	success: "text-success",
	danger: "text-danger",
} as const;

/*
 * One reserved line for field-adjacent status: never shifts what follows
 * because the height exists while empty. Status hues always pair with words;
 * callers choose the tone from the message itself.
 */
export function InlineFeedback({
	tone = "muted",
	children,
}: {
	tone?: keyof typeof tones;
	children?: ReactNode;
}) {
	return (
		<p
			role={tone === "danger" ? "alert" : "status"}
			aria-live={tone === "danger" ? "assertive" : "polite"}
			className={[
				"min-h-5 text-xs leading-4",
				tone === "danger" ? "field-error" : "",
				tone === "success" ? "field-success" : "",
				tones[tone],
			].join(" ")}
		>
			{children}
		</p>
	);
}
