import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog } from "@base-ui/react/dialog";
import { m } from "@oliumbi/i18n/messages";
import { X } from "lucide-react";
import type { ComponentProps, ReactNode, Ref } from "react";
import { controlClass } from "./field";

/*
 * Two modal shapes share this leaf: the alert for destructive confirmations and
 * the general dialog for content that needs room (an image picker, for
 * example). Both lift onto --surface-raised over the scrim with a strong
 * hairline — no shadow — and return focus to their trigger on close.
 */

export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	description,
	feedback,
	actions,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description?: ReactNode;
	feedback?: ReactNode;
	actions: ReactNode;
}) {
	return (
		<AlertDialog.Root open={open} onOpenChange={onOpenChange}>
			<AlertDialog.Portal>
				<AlertDialog.Backdrop className="fixed inset-0 z-[var(--z-overlay)] bg-scrim" />
				<AlertDialog.Popup className="overlay-reveal fixed left-1/2 top-1/2 z-[var(--z-modal)] w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-md border border-line-strong bg-surface-raised p-6">
					<AlertDialog.Title className="text-xl font-semibold tracking-heading text-fg">
						{title}
					</AlertDialog.Title>
					{description ? (
						<AlertDialog.Description className="mt-2 text-sm leading-relaxed text-fg-muted">
							{description}
						</AlertDialog.Description>
					) : null}
					{feedback}
					<div className="mt-6 flex justify-end gap-2">{actions}</div>
				</AlertDialog.Popup>
			</AlertDialog.Portal>
		</AlertDialog.Root>
	);
}

export function DialogRoot({
	children,
	...props
}: ComponentProps<typeof Dialog.Root>) {
	return <Dialog.Root {...props}>{children}</Dialog.Root>;
}

const triggerVariants = {
	control: `${controlClass} flex items-center gap-3 text-left data-popup-open:border-accent`,
	tile: [
		"group grid min-h-20 content-center gap-0.5 rounded-md border border-line-control bg-transparent px-4 py-3 text-left",
		"transition-colors enabled:hover:border-fg-muted enabled:hover:bg-surface data-popup-open:border-accent",
		"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
	].join(" "),
} as const;

export function DialogTrigger({
	variant = "control",
	className,
	children,
	...props
}: ComponentProps<typeof Dialog.Trigger> & {
	variant?: keyof typeof triggerVariants;
}) {
	return (
		<Dialog.Trigger
			className={[triggerVariants[variant], className ?? ""].join(" ")}
			{...props}
		>
			{children}
		</Dialog.Trigger>
	);
}

/*
 * The panel owns the fixed header and the scroll area, so a long grid cannot
 * push the title or the close control out of reach. `bodyRef` lets a caller
 * observe the scroll position (infinite asset loading).
 */
export function DialogPanel({
	title,
	description,
	children,
	footer,
	bodyRef,
}: {
	title: ReactNode;
	description?: ReactNode;
	children: ReactNode;
	footer?: ReactNode;
	bodyRef?: Ref<HTMLDivElement>;
}) {
	return (
		<Dialog.Portal>
			<Dialog.Backdrop className="fixed inset-0 z-[var(--z-overlay)] bg-scrim" />
			<Dialog.Popup className="overlay-reveal fixed left-1/2 top-1/2 z-[var(--z-modal)] flex max-h-[88vh] w-[min(94vw,72rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-md border border-line-strong bg-surface-raised">
				<header className="flex items-start justify-between gap-4 border-b border-line p-5">
					<div className="min-w-0">
						<Dialog.Title className="text-xl font-semibold tracking-heading text-fg">
							{title}
						</Dialog.Title>
						{description ? (
							<Dialog.Description className="mt-1 text-sm leading-relaxed text-fg-muted">
								{description}
							</Dialog.Description>
						) : null}
					</div>
					<Dialog.Close
						aria-label={m.close()}
						className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm text-fg-muted transition-colors hover:bg-bg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
					>
						<X size={18} aria-hidden="true" />
					</Dialog.Close>
				</header>
				<div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto p-5">
					{children}
				</div>
				{footer ? (
					<div className="border-t border-line p-4">{footer}</div>
				) : null}
			</Dialog.Popup>
		</Dialog.Portal>
	);
}
