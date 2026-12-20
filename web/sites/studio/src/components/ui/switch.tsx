import { Switch } from "@base-ui/react/switch";
import { useId } from "react";

/*
 * The only switch. Binary settings (visible, published, reservable, account
 * active, role grants, notification channels) are on/off states, not
 * multi-select choices; Checkbox stays for multi-select lists. The control is
 * a 44px target with its label wired through aria-labelledby, the track stays
 * square (4px radius), and checked is a neutral inversion so Signal remains
 * reserved for the primary action.
 */
export function SwitchField({
	name,
	label,
	description,
	checked,
	onChange,
	disabled,
}: {
	name?: string;
	label: string;
	description?: string;
	checked: boolean;
	onChange: (checked: boolean) => void;
	disabled?: boolean;
}) {
	const labelId = useId();
	const descriptionId = useId();
	return (
		<div className="flex items-start justify-between gap-4">
			<span className="grid gap-1 py-2.5">
				<span id={labelId} className="text-sm text-fg">
					{label}
				</span>
				{description ? (
					<span id={descriptionId} className="text-xs leading-4 text-fg-muted">
						{description}
					</span>
				) : null}
			</span>
			<Switch.Root
				name={name}
				checked={checked}
				disabled={disabled}
				onCheckedChange={(next) => onChange(Boolean(next))}
				aria-labelledby={labelId}
				aria-describedby={description ? descriptionId : undefined}
				className="group relative inline-flex h-11 w-14 shrink-0 cursor-pointer items-center rounded-sm border border-line-control bg-transparent p-1 transition-colors data-checked:border-fg data-checked:bg-fg data-disabled:cursor-not-allowed data-disabled:opacity-40"
			>
				<Switch.Thumb className="block size-8 rounded-sm bg-fg-muted transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] group-data-checked:translate-x-3.5 group-data-checked:bg-bg" />
			</Switch.Root>
		</div>
	);
}
