import type { DatabasePool } from "@oliumbi/database";
import { sql } from "drizzle-orm";
import { viewDaily } from "./schema";

/*
 * Server-side aggregate counting. The client sends one route id per resolved
 * navigation; no cookie, identifier or address is stored. Route ids are
 * validated against the site's route tree, so an unknown value collapses into
 * "other" and the table cannot be grown with arbitrary keys.
 */

export type AnalyticsSite = "jublawoma" | "unclet" | "zelglihof" | "oliumbi";

export function routeIds(tree: unknown): string[] {
	const ids: string[] = [];
	const visit = (node: unknown) => {
		if (!node || typeof node !== "object") return;
		const record = node as { id?: unknown; children?: unknown };
		if (typeof record.id === "string") ids.push(record.id);
		if (record.children && typeof record.children === "object")
			for (const child of Object.values(record.children)) visit(child);
	};
	visit(tree);
	return ids;
}

export function normalizedRoute(
	route: string,
	allowed: readonly string[],
): string {
	return allowed.includes(route) ? route : "other";
}

const FAILURE_LOG_INTERVAL_MS = 60_000;
let lastFailureLoggedAt = 0;

function logRecordFailure(error: unknown) {
	// A database outage would otherwise log once per page view. One line per
	// minute still makes the gap visible in the journal without flooding it.
	const now = Date.now();
	if (now - lastFailureLoggedAt < FAILURE_LOG_INTERVAL_MS) return;
	lastFailureLoggedAt = now;
	console.error("analytics view not recorded", error);
}

export type RouteAllowlist = readonly string[] | (() => readonly string[]);

export function createAnalytics(
	database: DatabasePool,
	site: AnalyticsSite,
	allowed: RouteAllowlist,
) {
	// A site's route module imports the generated route tree, which imports the
	// route modules back. Resolve the allowlist on the first request, after the
	// module graph has finished evaluating, instead of during that cycle.
	let resolved: readonly string[] | undefined;
	function normalize(route: string) {
		resolved ??= typeof allowed === "function" ? allowed() : allowed;
		return normalizedRoute(route, resolved);
	}
	async function record(route: string): Promise<void> {
		await database.db
			.insert(viewDaily)
			.values({
				site,
				day: sql`current_date`,
				route: normalize(route),
				views: 1,
			})
			.onConflictDoUpdate({
				target: [viewDaily.site, viewDaily.day, viewDaily.route],
				set: { views: sql`${viewDaily.views} + 1` },
			});
	}
	return {
		record,
		/**
		 * The public beacon is best-effort: a database outage must not turn a
		 * page view into a browser error, but the failure still belongs in the
		 * server journal (rate-limited).
		 */
		async recordBestEffort(route: string): Promise<void> {
			try {
				await record(route);
			} catch (error) {
				logRecordFailure(error);
			}
		},
	};
}

export interface TrafficDay {
	day: string;
	views: number;
}

export interface TrafficRoute {
	route: string;
	views: number;
}

export interface TrafficSummary {
	total: number;
	days: TrafficDay[];
	routes: TrafficRoute[];
	/** Routes beyond the displayed top list, aggregated into one bucket. */
	remaining: { routes: number; views: number } | null;
	today: number;
	last7: number;
	previousTotal: number;
	peak: TrafficDay | null;
}

export async function trafficSummary(
	database: DatabasePool,
	site: string,
	days = 30,
	topRoutes = 5,
): Promise<TrafficSummary> {
	const window = sql`${viewDaily.day} >= current_date - make_interval(days => ${days - 1})`;
	// Zero-fill the window so a quiet day keeps its place on the chart.
	const dayResult = await database.db.execute(sql`
		select to_char(series.day, 'YYYY-MM-DD') as day,
			coalesce(sum(${viewDaily.views}), 0)::int as views
		from generate_series(
			current_date - make_interval(days => ${days - 1}),
			current_date,
			interval '1 day'
		) as series(day)
		left join ${viewDaily}
			on ${viewDaily.site} = ${site} and ${viewDaily.day} = series.day
		group by series.day
		order by series.day
	`);
	const filledDays: TrafficDay[] = dayResult.rows.map((row) => ({
		day: String(row.day),
		views: Number(row.views),
	}));
	const [previous] = await database.db
		.select({
			views: sql<number>`coalesce(sum(${viewDaily.views}), 0)::int`,
		})
		.from(viewDaily)
		.where(
			sql`${viewDaily.site} = ${site}
				and ${viewDaily.day} >= current_date - make_interval(days => ${days * 2 - 1})
				and ${viewDaily.day} < current_date - make_interval(days => ${days - 1})`,
		);
	const routeRows = await database.db
		.select({
			route: viewDaily.route,
			views: sql<number>`sum(${viewDaily.views})::int`,
		})
		.from(viewDaily)
		.where(sql`${viewDaily.site} = ${site} and ${window}`)
		.groupBy(viewDaily.route)
		.orderBy(sql`sum(${viewDaily.views}) desc`);
	const limit = Math.max(1, topRoutes);
	const routes = routeRows.slice(0, limit);
	const rest = routeRows.slice(limit);
	const remaining = rest.length
		? {
				routes: rest.length,
				views: rest.reduce((sum, row) => sum + row.views, 0),
			}
		: null;
	const total = filledDays.reduce((sum, row) => sum + row.views, 0);
	const peak = filledDays.reduce<TrafficDay | null>(
		(best, row) =>
			row.views > 0 && (!best || row.views > best.views) ? row : best,
		null,
	);
	return {
		total,
		days: filledDays,
		routes,
		remaining,
		today: filledDays[filledDays.length - 1]?.views ?? 0,
		last7: filledDays.slice(-7).reduce((sum, row) => sum + row.views, 0),
		previousTotal: previous?.views ?? 0,
		peak,
	};
}
