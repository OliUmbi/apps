import { Button } from "@base-ui/react/button";
import { m } from "@oliumbi/i18n/messages";
import { ArrowRight } from "lucide-react";
import type { StudioSectionId } from "../model/navigation";
import { groupSections } from "../model/section-groups";
import type { StudioSite } from "../model/sites";
import { PublicSiteLink } from "./content/public-site-link";
import { TrafficOverview } from "./traffic-view";
import { AtmospherePanel } from "./ui/atmosphere-panel";
import { PageStack } from "./ui/page-header";
import { Body } from "./ui/text";

export function SiteOverview({
	site,
	onSelectSection,
}: {
	site: StudioSite;
	onSelectSection: (section: StudioSectionId) => void;
}) {
	const groups = groupSections(
		site.sections.filter((item) => item.id !== "overview"),
	);
	let row = 0;
	return (
		<PageStack>
			<AtmospherePanel layout="cover">
				<div className="flex w-full flex-col justify-between gap-10">
					<div className="flex items-start justify-between gap-4">
						<p className="ink-chip">{site.domain}</p>
						<p className="ink-chip" aria-hidden="true">
							{site.short}
						</p>
					</div>
					<h1 className="max-w-[14ch] text-3xl font-semibold leading-[0.95] tracking-display md:text-4xl">
						{m.studio_overview_title({ site: site.name })}
					</h1>
				</div>
			</AtmospherePanel>
			<div className="flex flex-wrap items-end justify-between gap-4">
				<Body>{m.studio_overview_description()}</Body>
				<PublicSiteLink site={site.id} />
			</div>
			<div className="grid border-t border-line">
				{groups.map((group) => (
					<section key={group.group} className="grid">
						<h2 className="border-b border-line pb-2 pt-5 font-mono text-xs font-medium uppercase tracking-label text-fg-muted">
							{group.label}
						</h2>
						{group.items.map((item) => {
							row += 1;
							const index = row;
							return (
								<Button
									key={item.id}
									className="group grid min-h-24 w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-start gap-4 border-b border-line py-5 text-left hover:bg-fg hover:text-bg"
									onClick={() => onSelectSection(item.id)}
								>
									<span className="pt-1 font-mono text-xs tabular-nums tracking-label text-fg-muted group-hover:text-bg">
										{String(index).padStart(2, "0")}
									</span>
									<span className="grid gap-1.5">
										<span className="text-xl font-semibold tracking-title md:text-2xl">
											{item.label()}
										</span>
										<span className="max-w-measure text-sm leading-6 text-fg-muted group-hover:text-bg">
											{item.description()}
										</span>
									</span>
									<ArrowRight
										className="mt-1.5 shrink-0 text-fg-muted transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] group-hover:translate-x-1 group-hover:text-bg"
										size={18}
										aria-hidden="true"
									/>
								</Button>
							);
						})}
					</section>
				))}
			</div>
			<TrafficOverview site={site.id} />
		</PageStack>
	);
}
