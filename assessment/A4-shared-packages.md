# A4 — Shared package and dependency map

**Status:** Started (package dispositions first pass)  
**Snapshot:** production tag `2026.12.21.3` (`ec597ce`), V017

## Package inventory

Counts are import-file references within `web/sites` and `web/packages` from `git grep "@oliumbi/<package>"`.

| Package | References | Current consumers | Current concern | Target disposition |
| --- | ---: | --- | --- | --- |
| `contracts` | 169 | all sites, data packages, http-client, ui, assets, notifications | Shared Zod validation, errors, links, notifications event names, simple Markdown | **Split:** platform owns domain validation/error codes/notification events; `web` keeps/generated contract types, client-side validation UX, link safety, simple Markdown rendering, localized error mapping |
| `database` | 76 | sites, data packages, analytics, queue, notifications | Drizzle connection/types, generic content repository, pagination, content errors | **Platform:** move persistence/repositories/transaction types; retire from `web` after split |
| `jublawoma-data` | 33 | jublawoma, studio | Jublawoma content repositories, forms, donation service/email, document slots, asset usage | **Platform:** move domain/services/repositories; `web` keeps presentation/form components and generated API client |
| `unclet-data` | 21 | unclet, studio | Unclet content repositories, forms, inquiry/review services/emails, asset usage | **Platform** (same split as above) |
| `zelglihof-data` | 42 | zelglihof, studio | Zelglihof content repositories, forms, reservation/newsletter/campaign services/emails, asset usage | **Platform** (same split as above) |
| `queue` | 20 | data packages, notifications | Queue producer client + email message shape/reference hashing | **Platform:** move queue/outbox producer and message contracts; `web` only calls platform endpoints, no queue access |
| `notifications` | 11 | data packages, studio | Notification recipient resolution, inbox insert + email queue dispatch | **Platform:** notification module/templates/outbox; `web` uses inbox API + generated types |
| `i18n` | 249 | all sites, studio, ui, data packages | Paraglide messages, runtime/server, Vite plugin; UI/validation/email copy currently mixed | **Web:** UI/validation/error translations; platform templates own email/notification localized content; extract/avoid web dependency from platform |
| `ui` | 31 | jublawoma, unclet, zelglihof, studio | Shared Alert, paginated list, pagination state, responsive image, Markdown, submission form hook | **Web:** keep only proven shared UI primitives; site-specific layout/wording stays in sites; no universal component layer |
| `assets` | 29 | public sites, studio | Asset URLs/sizes/schemas + public image/document server proxies + HTTP client | **Split:** platform owns asset service/storage/metadata/variants/usage; `web` keeps URL helpers/responsive image presentation and proxies/routes until routing decision |
| `analytics` | 18 | all sites + studio | Anonymous beacon client + server counter write + schema | **Split:** platform owns counter ingestion/aggregation/schema; `web` keeps beacon client/route integration |
| `seo` | 13 | jublawoma, unclet, zelglihof | Metadata/sitemap helpers | **Web:** stays in web (SSR/SEO responsibility) |
| `environment` | 11 | all sites | Vite env handling | **Web:** stays in web |
| `query` | 9 | public sites, studio | TanStack Query provider/index | **Web:** stays in web |
| `http-client` | 9 | studio, identity, messaging, assets | Service HTTP client, problem body parsing, pagination | **Split:** generated platform client replaces service-specific clients; `web` keeps problem/error mapping for UI; service client packages retire |
| `identity` | 9 | studio | Identity service HTTP client, password/schemas/types | **Platform/contract:** identity endpoints + OpenAPI/generated client; `web` keeps login/profile UI and client-side schemas |
| `messaging` | 5 | studio | Messaging service HTTP client/schemas/types | **Platform/contract:** messaging endpoints + generated client; `web` keeps Studio message UI |

## Notes and edge findings

- `i18n` currently serves both UI copy and data-package/email copy (`web/packages/*-data/*.email.ts` import `m`); email copy must move to platform versioned templates. Do not move the whole Paraglide package into platform.
- `contracts` currently mixes domain validation with presentation/error/link helpers; split carefully so platform validation is source of truth and web keeps lightweight UX validation derived from the contract.
- `database` and data packages are deeply coupled (76 + 33/21/42 refs); migration must proceed slice by slice with no new web DB usage.
- `assets` and `analytics` already have clear client/server splits (`public-image.server`, `analytics/server`) that can map to platform APIs while web keeps presentation/beacon pieces.
- `ui` is already a small shared set; keep it small and avoid moving site-specific components into a universal layer.
- Service-specific clients (`identity`, `messaging`, `assets` HTTP pieces, `http-client`) should be replaced by the generated platform client; avoid maintaining two client layers.

## Unmapped items

- Exact import graph per file (for slice ownership): pending in A11/Phase 4.
- Package tests disposition: pending per slice.
- Which `contracts` helpers move to generated/OpenAPI schema vs remain hand-written web helpers: pending A7/A11.
- Design token package future consumption: pending design/standards evolution.

## Risks found

- Moving data packages without moving their email templates creates hidden i18n/platform coupling.
- Keeping old service clients alongside generated client creates drift and duplicate error handling.
- `contracts` split can create validation drift if web keeps business rules; only UX validation should remain.
- Shared `ui` growth could violate site independence; review each addition against the “two real consumers” rule.

## Open decisions

- Generated client/contract package location and publication.
- Asset/document routing split between platform service and web presentation/proxy.
- Whether `simple-markdown` rendering stays web-only (likely) and whether platform stores/validates Markdown syntax.
- How `ui` and `design` relate long-term (guidelines/tokens vs small shared primitives).

## Sources read

- `web/packages/*/package.json`, `src/index.ts` and package exports
- `git grep "@oliumbi/<package>"` counts across `web/sites` and `web/packages`
- A1/A3/A5/A7/A11 drafts and plan D-P06/D-P16.
