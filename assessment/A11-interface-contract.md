# A11 — Platform/web interface contract (draft)

**Status:** Draft v0 skeleton — candidate endpoints derived from A1/A3/A5/A7; detailed draft in [A11-contract-v0.md](A11-contract-v0.md)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), schema `V017`  
**Rule:** interface contract comes before implementation; browser → TanStack → platform; no DB access in web after split; schema frozen through split.

## Three vertical slices to validate the contract format

1. **Aggregated SSR read page** — content + assets + metadata; one/few platform calls; caching/degraded behavior; SEO/accessibility parity.
2. **Transactional public form** — e.g. reservation/inquiry/donation: validation, idempotency, row locks/stock, notification/email template, error mapping.
3. **Studio/asset/document flow** — platform-issued session/token, upload, alt/usage checks, deletion guard, public document URL.

## Candidate endpoint inventory

Draft v0: [A11-endpoint-candidates.csv](A11-endpoint-candidates.csv) — 92 candidate endpoints/endpoint groups covering:

- public site read models and submissions (Jublawoma/Uncle-T/Zelglihof),
- analytics beacon and public asset/document/slot routes,
- platform-issued auth/session and account profile/notifications,
- Studio accounts/audit/traffic/messages,
- assets/images/documents and Jublawoma document slots,
- newsletter subscribers/campaign send/test/delivery,
- Studio content CRUD groups for Jublawoma, Uncle-T and Zelglihof.

Columns: `Endpoint ID | Method | Path | UseCase | Consumer | Auth | Inputs | Response | ValidationErrors | TransactionIdempotency | SideEffectsTemplates | Assets | CacheDegraded | CallBudget | VersionDeprecation | SourceIds | Notes`.

This is a draft for contract review, not an accepted API. Grouping/aggregation and exact schemas still need owner review and parity spikes.

## Contract sections to draft

- **Read models:** aggregated by use case, not page layout; shared only where web/mobile genuinely overlap; call budget per page.
- **Error contract:** stable code, field/path, parameters, request ID, optional English developer message; mandatory fallback; generic unexpected-error shape; compatibility rules for new codes/enums.
- **Validation contract:** platform rule source; web derives UX validation from contract; async/platform-only checks disclosed by codes; no duplicated business validation.
- **Session/token contract:** platform-issued opaque token; TanStack cookie (`__Host-`, HttpOnly, Secure, SameSite=Lax); forwarding; logout/revocation/role changes; CSRF at TanStack; anonymous public flows; mobile path.
- **Template contract:** platform-owned, versioned key/fields/locale; old endpoints resolve old template versions; rendered snapshot/abbreviation policy; preview/test; escaping/security; abuse limits; retention/deprecation.
- **Asset/document contract:** upload, variants, alt metadata, public/private URLs, caching, deletion/usage rules, legacy fallback removal, DB/media backup consistency.
- **Degraded-mode contract:** static/legal pages available from web alone; dynamic content unavailable; fail-fast/timeouts/circuit breakers; user-visible degraded state documented in design.
- **Versioning/deprecation:** major versioning; compatible optional/additive changes per case; breaking changes new version; error/enum policy; consumer inventory; deprecation window; generated client policy.
- **Spring Modulith/module ownership:** module map, table ownership, public interfaces/read models, event/outbox rules and cleanup.

## Candidate slice notes (initial)

### Slice 1 — SSR read page (e.g. Jublawoma events/stories or Zelglihof products)
- Current sources: `web/sites/*/src/data/*` public GET server functions + data packages.
- Needs: read model, asset URLs/variants, metadata/SEO, caching/ETag, degraded behavior, call budget.
- Open: how much aggregation per endpoint; how assets are routed; how platform outage renders.

### Slice 2 — Transactional public form (e.g. Zelglihof reservation or Uncle-T inquiry)
- Current sources: `web/sites/zelglihof/src/data/reservations.ts`, `web/sites/unclet/src/data/inquiries.ts`, `web/packages/*-data/*service*`.
- Needs: validation contract, idempotency key, transaction/row lock, queue/email/template version, notification/outbox, error codes, user-facing error translation.
- Open: exact current lock/idempotency behavior; template variables/version; degraded/outage behavior.

### Slice 3 — Studio/asset/document flow
- Current sources: `web/sites/studio/src/server/auth.server.ts`, `session.ts`, `assets.functions.ts`, `document-slots.functions.ts`, asset/document routes.
- Needs: platform-issued token/cookie, upload/alt/usage/delete, public document URL/legacy fallback, role/project scope, audit.
- Open: asset routing through web vs direct; private/public document auth; upload idempotency.

## Unmapped items

- Endpoint schema details/parity spikes: pending for the three slices.
- Contract v0 review with owner: pending.
- Error/validation/template/asset/session contract details: pending (draft sections below).
- Mobile-specific endpoints beyond shared auth/identity: intentionally deferred; mobile mostly different use cases.

## Risks found

- Aggregated endpoints can become page-shaped; keep use-case naming and share only real overlap.
- Error-code compatibility must not become version churn; fallback mandatory.
- Template/version/rendering and session/token details are cross-cutting blockers for slices 2/3.
- Schema freeze exceptions during slice work need an explicit approval path.

## Open decisions

- Exact endpoint shapes for the three slices.
- Template version/storage/rendering details.
- Asset routing/caching/URL contract.
- Session token opaque vs JWT/mobile path.
- Call budgets/timeouts/degraded UX thresholds.

## Sources read

- A1, A3, A5, A7 drafts.
- Plan D-P01–D-P19 and phase 1/2 rules.
