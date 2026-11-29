import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog } from "@base-ui/react/dialog";
import { m } from "@oliumbi/i18n/messages";
import { X } from "lucide-react";
import type { ComponentProps, ReactNode, Ref } from "react";
import { controlClass } from "./field";

/*
 * Two modal shapes share this leaf: the alert for destructive confirmations and
 * the general dialog for content that needs room (an image picker, for
 * example). Both centre a panel over a dimmed canvas and return focus to their
 * trigger on close.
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
				<AlertDialog.Backdrop className="fixed inset-0 z-40 bg-canvas/80" />
				<AlertDialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-panel border border-line bg-layer-2 p-6 shadow-overlay">
					<AlertDialog.Title className="text-lg font-semibold tracking-tight text-fg">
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
	control: `${controlClass} flex items-center gap-3 text-left data-popup-open:border-interactive`,
	tile: [
		"group grid min-h-20 content-center gap-0.5 rounded-panel border border-line-control bg-layer-1 px-4 py-3 text-left",
		"transition-colors hover:border-fg-subtle hover:bg-layer-2 data-popup-open:border-interactive",
		"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive",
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
			<Dialog.Backdrop className="fixed inset-0 z-40 bg-canvas/80" />
			<Dialog.Popup className="fixed left-1/2 top-1/2 z-50 flex max-h-[88vh] w-[min(94vw,72rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-panel border border-line bg-layer-2 shadow-overlay">
				<header className="flex items-start justify-between gap-4 border-b border-line-subtle p-5">
					<div className="min-w-0">
						<Dialog.Title className="text-lg font-semibold tracking-tight text-fg">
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
						className="inline-flex size-9 shrink-0 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-layer-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive"
					>
						<X size={18} aria-hidden="true" />
					</Dialog.Close>
				</header>
				<div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto p-5">
					{children}
				</div>
				{footer ? (
					<div className="border-t border-line-subtle p-4">{footer}</div>
				) : null}
			</Dialog.Popup>
		</Dialog.Portal>
	);
}
