import type { SiteId } from "@oliumbi/contracts";
import { m } from "@oliumbi/i18n/messages";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listTraffic } from "../server/traffic.functions";
import { Alert } from "./ui/alert";
import { Button } from "./ui/button";
import { LoadingState } from "./ui/loading";
import { Panel } from "./ui/panel";
import {
	tableCellClass,
	tableClass,
	tableHeadCellClass,
	tableHeadRowClass,
	tableNumberClass,
} from "./ui/table";
import { Body, Title } from "./ui/text";

export function TrafficOverview({ site }: { site: SiteId }) {
	const list = useServerFn(listTraffic);
	const query = useQuery({
		queryKey: ["traffic", site],
		queryFn: () => list({ data: { site } }),
	});
	const summary = query.data;
	return (
		<section
			className="grid gap-5 border-t-2 border-line-strong pt-5"
			aria-labelledby="traffic-heading"
		>
			<div className="grid gap-2">
				<Title as="h2" size="md">
					<span id="traffic-heading">{m.studio_traffic()}</span>
				</Title>
				<Body>{m.studio_traffic_description()}</Body>
			</div>
			{query.isError ? (
				<Alert>
					<span>{m.error_generic()}</span>
					<Button size="sm" onClick={() => void query.refetch()}>
						{m.retry()}
					</Button>
				</Alert>
			) : null}
			{query.isPending ? <LoadingState rows={3} /> : null}
			{summary && summary.total === 0 && (
				<Body>{m.studio_traffic_empty()}</Body>
			)}
			{summary && summary.total > 0 && (
				<>
					<p className="font-mono text-sm font-medium text-fg">
						{m.studio_traffic_total({ total: summary.total })}
					</p>
					<div className="grid items-start gap-6 xl:grid-cols-2">
						<Panel title={m.studio_traffic_top()}>
							<div className="overflow-x-auto">
								<table className={tableClass}>
									<thead>
										<tr className={tableHeadRowClass}>
											<th scope="col" className={tableHeadCellClass}>
												{m.studio_traffic_route()}
											</th>
											<th
												scope="col"
												className={`${tableHeadCellClass} text-right`}
											>
												{m.studio_traffic_views()}
											</th>
										</tr>
									</thead>
									<tbody>
										{summary.routes.map((row) => (
											<tr key={row.route}>
												<th
													scope="row"
													className={`${tableCellClass} font-mono font-normal`}
												>
													{row.route}
												</th>
												<td
													className={`${tableCellClass} ${tableNumberClass} text-right`}
												>
													{row.views}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</Panel>
						<Panel title={m.studio_traffic_day()}>
							<div className="overflow-x-auto">
								<table className={tableClass}>
									<thead className="sr-only">
										<tr>
											<th scope="col">{m.studio_traffic_day()}</th>
											<th scope="col">{m.studio_traffic_views()}</th>
										</tr>
									</thead>
									<tbody>
										{summary.days.map((row) => (
											<tr key={row.day}>
												<th
													scope="row"
													className={`${tableCellClass} font-normal`}
												>
													{row.day}
												</th>
												<td
													className={`${tableCellClass} ${tableNumberClass} text-right`}
												>
													{row.views}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</Panel>
					</div>
				</>
			)}
		</section>
	);
}
