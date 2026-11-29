import type { ComponentProps, CSSProperties } from "react";
import { DayPicker, type DropdownProps } from "react-day-picker";
import "react-day-picker/style.css";
import { ChevronDown } from "lucide-react";
import "./calendar.css";

/* Day Picker owns its calendar variables; the scoped stylesheet supplies the
 * state treatments that its variables alone cannot express. */
const theme = {
	"--rdp-accent-color": "var(--color-fg)",
	"--rdp-accent-background-color": "var(--color-layer-2)",
	"--rdp-color": "var(--color-fg)",
	"--rdp-outline": "2px solid var(--color-interactive)",
	"--rdp-disabled-color": "var(--color-fg-disabled)",
	"--rdp-day-width": "40px",
	"--rdp-day-height": "40px",
	"--rdp-day_button-width": "36px",
	"--rdp-day_button-height": "36px",
	"--rdp-day_button-border-radius": "var(--radius-control)",
	"--rdp-day_button-border": "1px solid transparent",
	"--rdp-selected-border": "1px solid var(--color-fg)",
	"--rdp-nav-button-width": "36px",
	"--rdp-nav-button-height": "36px",
	"--rdp-nav-height": "40px",
	"--rdp-outside-opacity": "0.45",
	"--rdp-weekday-opacity": "1",
} as CSSProperties;

/*
 * The month and year jump targets. Day Picker's default is a transparent native
 * select under a text label: the label's width follows the month name and the
 * native popup ignores the Studio palette. This select is visible, fixed-width
 * and inherits `color-scheme: dark` from the page.
 */
function CalendarDropdown({ options, ...selectProps }: DropdownProps) {
	// Month values are 0-11; the year list starts in the past. This avoids
	// depending on Day Picker's (translated) aria label.
	const isYear = (options?.[0]?.value ?? 0) > 31;

	return (
		<span className="relative inline-flex items-center">
			<select
				{...selectProps}
				className={[
					"h-8 appearance-none rounded-control border border-transparent bg-transparent text-sm font-semibold text-fg",
					"pl-2 pr-7 transition-colors hover:border-line-control hover:bg-field",
					"focus:border-interactive focus:bg-field focus:outline-none",
					"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive",
					isYear ? "w-20 text-center" : "w-28",
				].join(" ")}
			>
				{options?.map((option) => (
					<option
						key={option.value}
						value={option.value}
						disabled={option.disabled}
					>
						{option.label}
					</option>
				))}
			</select>
			<ChevronDown
				size={14}
				className="pointer-events-none absolute right-2 text-fg-subtle"
				aria-hidden="true"
			/>
		</span>
	);
}

export function Calendar({
	components,
	...props
}: ComponentProps<typeof DayPicker>) {
	return (
		<div className="p-3 text-sm">
			<DayPicker
				{...props}
				components={{ Dropdown: CalendarDropdown, ...components }}
				className="studio-calendar"
				style={theme}
			/>
		</div>
	);
}
