import { siteIds } from "@oliumbi/contracts";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { listAuditEvents } from "./audit.server";
import { studioAuthorization } from "./studio-authorization";

// "studio" is the scope for account-level events; the public sites keep their
// SiteId values. Admin-only either way: a site role cannot read the trail.
const auditScopeSchema = z.union([z.enum(siteIds), z.literal("studio")]);

export const listAudit = createServerFn({ method: "GET" })
	.middleware([studioAuthorization()])
	.validator(z.object({ site: auditScopeSchema.nullable() }))
	.handler(async ({ data }) => {
		return listAuditEvents({
			site: data.site ?? undefined,
			limit: 200,
		});
	});
