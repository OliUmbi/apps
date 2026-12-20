import { m } from "@oliumbi/i18n/messages";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import {
	MenuItem,
	MenuPanel,
	MenuRoot,
	MenuSeparator,
	MenuTrigger,
} from "./ui/menu";

/*
 * Top-right account control. The trigger shows the account monogram and name
 * (monogram only on small screens) and opens the only account menu: profile
 * and sign-out. This replaces the old fixed rail footer so account actions
 * live next to notifications in the one global bar.
 */
export function AccountMenu({
	displayName,
	onProfile,
	onLogout,
	logoutPending,
}: {
	displayName: string;
	onProfile: () => void;
	onLogout: () => void;
	logoutPending: boolean;
}) {
	const initial = displayName.trim().slice(0, 1).toUpperCase() || "?";
	return (
		<MenuRoot>
			<MenuTrigger
				variant="compact"
				aria-label={`${m.studio_account_area()}: ${displayName}`}
			>
				<span
					className="grid size-7 shrink-0 place-items-center rounded-sm bg-fg font-mono text-2xs font-semibold text-bg"
					aria-hidden="true"
				>
					{initial}
				</span>
				<span
					className="hidden max-w-[10rem] truncate text-sm text-fg sm:inline"
					aria-hidden="true"
				>
					{displayName}
				</span>
				<ChevronDown
					size={14}
					className="hidden shrink-0 text-fg-muted sm:block"
					aria-hidden="true"
				/>
			</MenuTrigger>
			<MenuPanel align="end">
				<MenuItem onClick={onProfile}>
					<UserRound size={16} aria-hidden="true" />
					{m.studio_my_profile()}
				</MenuItem>
				<MenuSeparator />
				<MenuItem onClick={onLogout} disabled={logoutPending}>
					<LogOut size={16} aria-hidden="true" />
					{logoutPending ? m.studio_sign_out_pending() : m.studio_sign_out()}
				</MenuItem>
			</MenuPanel>
		</MenuRoot>
	);
}
