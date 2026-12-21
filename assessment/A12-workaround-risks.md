# A12 — Workaround-risk register

**Status:** Started — design inputs for platform/web interface and implementation.  
**Rule:** each risk needs a design decision, a test/spike and a stop condition; update in the same change as the related contract.

| ID | Risk / workaround zone | Design decision / guardrail | Test or spike | Stop condition |
| --- | --- | --- | --- | --- |
| W-01 | Email/notification template localization, versioning, rendering, security | Platform owns versioned templates; old endpoint resolves old template version; field schema/validation; rendered snapshot/abbreviation; escaping/SSTI prevention; preview/test; abuse limits; unsubscribe/branding; retention | Template contract test: old version renders for old contract; preview/test send; injection/escape test; delivery record keeps rendered snapshot | A template needs arbitrary code or endpoint-specific ad hoc fields; old notifications re-render differently; platform cannot render when web is down |
| W-02 | Validation/error contract and translation drift | Platform is validation source; structured codes/fields/params; web derives UX validation; platform English developer messages; mandatory fallback + generic error; version rules for error codes/enums | Contract tests for every error code; old-client fallback with new code; field/async/cross-field/file validation spike; German form error accessibility test | Web duplicates business rules; unknown error renders raw/blank; new validation requires version churn without policy; generated client rejects new codes |
| W-03 | Transactions, locks, idempotency and side effects | Use-case transaction boundaries in platform; outbox/events for email/notifications/queue; idempotency keys; preserve stock/donation row locks; no external side effect inside uncommitted transaction | Concurrency/duplicate-submit tests for reservation/donation/inquiry; outbox retry/idempotency test; failure between DB commit and send | Same table has two write owners; duplicate email/submission; side effect committed without DB row; manual compensating scripts needed |
| W-04 | Session/token, CSRF, logout/revocation | Platform issues opaque token; TanStack holds cookie only; forwards token; platform validates/revokes; CSRF at TanStack; logout clears cookie + revokes; outage keeps cookie | Login/logout/expiry/revocation/role-change E2E; Studio cookie attributes; public anonymous form CSRF/rate-limit test; platform outage behavior | TanStack stores session state; cookie cannot be forwarded safely; logout/role change requires manual cache clear; CSRF bypass |
| W-05 | Degraded mode / static legal pages / SSR failure | Static/legal pages in web; dynamic content unavailable on platform outage; fail-fast timeouts/circuit breakers; documented degraded UX; SEO/accessibility fallback | Outage simulation: platform down/slow; legal/static pages 200; dynamic degraded page; no hanging SSR | Legal page depends on platform; blank/hanging page; stale cache treated as second backend; degraded state not disclosed |
| W-06 | Schema freeze, dual writes, migration transition | Schema frozen through split; one write owner per table/use case; urgent exception only when transition impossible without persistence; additive/backward-compatible/tested; platform owns Flyway history from V017 | Dual-path compatibility tests; migration exception review; rollback with platform-written data; restore drill before cutover | Two writers on same table without shared invariants; schema change during split; old apps cannot read platform-written data |
| W-07 | Asset/document URLs, caching, backup consistency | Platform owns storage/metadata/variants/alt/usage/delete; stable public URL contract; decide web proxy vs direct route; cache headers; backup DB + media together; legacy fallback temporary | Upload/alt/delete/usage E2E; public image/PDF URL/cache/range test; private document auth; restore media+DB consistency | URL changes break existing pages/SEO; media not in backup; deletion guard bypassed; private document exposed |
| W-08 | Version/error/enum evolution and consumer drift | Breaking changes new version; optional/additive per case; error codes compatible with fallback; minor low-logic enum changes allowed; fast deprecation with window; consumer inventory | Breaking-change CI check; old web/mobile consumer against new platform; deprecation usage metrics; generated client diff | Platform cannot release without updating all consumers; old mobile breaks; silent enum handling; unbounded endpoint versions |
| W-09 | Multi-project identity/data isolation | One shared deployment; identity/access/project scoping; shared-data ownership rules; table ownership; project-aware audit/retention | Cross-project access-denied tests; shared-data permission tests; role/project scope tests | "Mostly personal" shortcut bypasses scoping; one project can read/write another; shared table has no owner |
| W-10 | Spring Modulith events/outbox and module boundaries | Module map; table ownership; no cross-module repository access; events only for side effects; idempotent consumers; event row retention/cleanup | `ApplicationModules.verify()`; cross-module dependency test; outbox duplicate/retry/cleanup test | Modules access each other's tables; event chain hides simple flow; event table grows without cleanup |
| W-11 | Cross-repo agent workflow and standards drift | Minimal standards/handbook; workspace map; per-repo AGENTS/README/ADR; generated client/contract checks; work-package boundaries; docs move with behavior | Walking skeleton across platform/web/local stack; agent work-package trial; CI template check | Agents invent contracts/endpoints; generated files edited by hand; setup/change time grows without measurement |

## Unmapped items

- Owner for each risk/test and due phase gate: pending.
- Detailed test cases for W-01/W-02/W-03/W-04: pending in A11 contract work.
- Design documentation for degraded/static/legal pages: pending in design/standards.

## Risks found

- W-01/W-02/W-03/W-04 are interface blockers for the three vertical slices.
- W-06/W-08/W-09 are highest-impact operational/security risks during transition.
- W-11 is the main development-agility risk; walking skeleton must prove it early.

## Open decisions

- Template storage/engine/snapshot policy.
- Error/enum compatibility policy details.
- Session token implementation and CSRF mechanism.
- Asset routing through web vs direct platform/Caddy.
- Migration execution/roles and schema exception approval process.
- Standards/workspace tooling shape.

## Sources read

- Plan D-P07/D-P08/D-P09/D-P10/D-P12/D-P13/D-P14/D-P15/D-P17/D-P18
- Assessment A1, A3, A5, A7, A11.
