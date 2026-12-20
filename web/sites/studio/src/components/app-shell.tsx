import { m } from "@oliumbi/i18n/messages";
import { LogOut, MenuIcon, UserRound } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { StudioNavigation, StudioWorkspace } from "../model/navigation";
import { AccountNotificationBell } from "./notification-bell";
import { StudioBrand } from "./ui/brand";
import { Button, IconButton } from "./ui/button";
import { Drawer, DrawerClose } from "./ui/drawer";
import { NavItem } from "./ui/nav";
import { Sidebar, SidebarFooter, SidebarHeader } from "./ui/sidebar";
import { TopBar } from "./ui/top-bar";
import { WorkspaceNavigation } from "./workspace-navigation";

/*
 * The application frame: navigation rail on the left, context bar and content
 * on the right. Header and account footer stay fixed; only the navigation
 * column scrolls. Structure only; every visual detail is a leaf in `ui/`.
 */
export function AppShell({
	workspace,
	navigation: actions,
	actor,
	onLogout,
	logoutPending,
	children,
}: {
	workspace: StudioWorkspace;
	navigation: StudioNavigation;
	actor: { displayName: string };
	onLogout: () => void;
	logoutPending: boolean;
	children: ReactNode;
}) {
	const [open, setOpen] = useState(false);
	const main = useRef<HTMLElement>(null);
	const context = workspaceContext(workspace);
	const viewKey = `${workspace.site.id}:${workspace.area}:${workspace.section}`;
	const lastViewKey = useRef(viewKey);
	useEffect(() => {
		if (lastViewKey.current === viewKey) return;
		lastViewKey.current = viewKey;
		window.scrollTo({ top: 0 });
		main.current?.focus({ preventScroll: true });
	}, [viewKey]);

	const accountFooter = (
		<SidebarFooter>
			<div className="grid gap-1">
				<NavItem
					icon={UserRound}
					active={workspace.area === "profile"}
					onClick={() => {
						actions.openProfile();
						setOpen(false);
					}}
				>
					{actor.displayName}
				</NavItem>
				<Button
					variant="ghost"
					className="w-full justify-start"
					onClick={() => {
						setOpen(false);
						onLogout();
					}}
					disabled={logoutPending}
				>
					<LogOut size={16} aria-hidden="true" />
					{logoutPending ? m.loading() : m.studio_sign_out()}
				</Button>
			</div>
		</SidebarFooter>
	);

	return (
		<div className="flex min-h-dvh">
			<a
				className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[var(--z-skip-link)] focus:rounded-sm focus:bg-fg focus:px-4 focus:py-3 focus:font-mono focus:text-xs focus:font-medium focus:uppercase focus:tracking-label focus:text-bg"
				href="#main"
			>
				{m.skip_to_content()}
			</a>
			<Sidebar>
				<SidebarHeader>
					<StudioBrand
						compact
						onClick={() => actions.selectSite(workspace.site.id)}
					/>
				</SidebarHeader>
				<div className="min-h-0 flex-1 overflow-y-auto">
					<WorkspaceNavigation
						workspace={workspace}
						navigation={actions}
						onNavigate={() => undefined}
					/>
				</div>
				{accountFooter}
			</Sidebar>

			<Drawer open={open} onOpenChange={setOpen} title={m.navigation()}>
				<SidebarHeader action={<DrawerClose label={m.close()} />}>
					<StudioBrand compact />
				</SidebarHeader>
				<div className="min-h-0 flex-1 overflow-y-auto">
					<WorkspaceNavigation
						workspace={workspace}
						navigation={actions}
						onNavigate={() => setOpen(false)}
					/>
				</div>
				{accountFooter}
			</Drawer>

			<div className="flex min-w-0 flex-1 flex-col">
				<TopBar
					leading={
						<IconButton
							label={m.open_navigation()}
							className="md:hidden"
							onClick={() => setOpen(true)}
						>
							<MenuIcon size={18} aria-hidden="true" />
						</IconButton>
					}
					label={context.label}
					title={context.title}
					trailing={
						<AccountNotificationBell
							active={workspace.area === "notifications"}
							onClick={() => actions.openNotifications()}
						/>
					}
				/>
				<main
					ref={main}
					id="main"
					tabIndex={-1}
					className="mx-auto w-full max-w-[90rem] scroll-mt-16 px-4 py-8 md:px-8 md:py-10"
				>
					{children}
				</main>
			</div>
		</div>
	);
}

function workspaceContext({ site, area, section }: StudioWorkspace) {
	if (area === "profile")
		return {
			label: m.studio_account_area(),
			title: m.studio_my_profile(),
		};
	if (area === "notifications")
		return {
			label: m.studio_account_area(),
			title: m.studio_notifications(),
		};
	if (area === "administration")
		return {
			label: m.studio_system(),
			title:
				section === "messages"
					? m.studio_messages()
					: section === "audit"
						? m.studio_audit()
						: m.studio_accounts(),
		};
	return {
		label: site.name,
		title: site.sections.find((item) => item.id === section)?.label(),
	};
}
