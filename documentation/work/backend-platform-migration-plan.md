# Platform / Web / Infrastructure migration plan

**Status:** In progress — ADR-001–012 accepted (2026-12-22); `standards` initialized; `platform` foundation + Jublawoma public reads + identity sessions + assets metadata implemented with tests; `web`/`infrastructure` placeholders; no production changes (see [assessment/README.md](../../assessment/README.md) and `platform/documentation/assumptions.md`)
**Scope:** Split `apps` into independently owned `platform`, `web`, `standards`, `infrastructure` and (later) `mobile`, with `design` evolving as the design-language project. Archive `apps` only after the split is live and stable.
**Plan rule:** no implementation phase starts until the preceding gate is accepted. The platform/web interface contract comes first and is derived from current database usage. Keep the current `apps` deployment working until the split release is verified.

## 0. Decision register

These decisions are the current direction for the migration. Detailed ADRs can refine wording, but a change to any of these is a new decision, not an implementation detail.

| ID | Decision | Status / consequence |
| --- | --- | --- |
| D-P01 | The shared backend is named `platform`. It is a multi-project Java / Spring Boot modular monolith, not a microservice fleet. | `platform` owns shared domain logic, persistence, API, templates, assets, messaging, notifications, analytics and cleanup jobs. |
| D-P02 | `platform` is one shared deployment serving multiple projects, isolated by identity, access and project scoping. | Mostly personal projects keep the model simple, but project/tenant boundaries are still enforced and tested. |
| D-P03 | `platform` contains code that must be reachable by multiple machines/clients. Local-only personal projects (`cv`, `study`) can stay in their own repos without becoming platform modules. | Platform scope is defined by runtime/client need, not by “all projects”. |
| D-P04 | Browser traffic goes browser → TanStack (`web`) → `platform`; browsers do not call `platform` directly. `platform` exposes public/authenticated API endpoints for other clients when a project needs them. | `web` is the SSR/BFF layer. Public/authenticated platform APIs use the same auth model; web aggregates and passes session context. |
| D-P05 | `platform` owns identity and issues sessions/tokens. TanStack holds only the browser cookie and forwards the token; TanStack has no session store. | Logout/revocation/role changes are controlled by `platform`. Web uses an opaque token; JWT remains a future mobile consideration. |
| D-P06 | `web` owns visual/flow state, routing, SSR, accessibility, metadata/SEO, minimal caching, contract validation, UI/validation/error translations and degraded-mode UI. | `web` does not own domain logic, database access, secrets or sessions. Minimal caching means no second backend/database replica. |
| D-P07 | `platform` owns domain validation rules and returns structured errors with stable codes. `web` derives UX validation from the API contract; platform-only validation is disclosed through clear error codes. | Platform error messages are English developer-facing text; consumers translate user-facing errors. Generic fallback is always required. |
| D-P08 | `platform` owns email/notification templates and their localized content. Templates are versioned and old template versions remain usable by old endpoints/message contracts. | UI, validation and error copy live in `web`; template content is the explicit platform translation exception. Templates need validation, escaping, preview/test sends and abuse limits. |
| D-P09 | `platform` owns the database. Backup, restore, monitoring and migration execution are the explicit database-access exceptions. Cleanup/retention jobs run inside `platform`; no cleanup runs while platform is down. | Runtime roles are least-privilege; schema/migration ownership and execution details remain an open decision. |
| D-P10 | The current schema is frozen during the web/platform split; only an urgent exception is allowed when a transition cannot reasonably be implemented without adding persistence. | Each slice is translated locally and checked for behaviour changes. Schema cleanup/redesign is a separate later project after the split checkpoint. |
| D-P11 | No split release is made until `web` and `platform` are separated and properly implemented. During the transition, behaviour is translated feature by feature and checked after each step. | Keep `apps` as production/rollback until the split checkpoint passes; no user-facing behaviour change at the checkpoint. |
| D-P12 | API endpoints are versioned and documented with OpenAPI. Breaking changes require a new version; minor additive/optional changes are assessed per case; deprecation is fast but leaves a window before deletion. | Error codes are kept compatible with a mandatory fallback; enums may change only when the change is minor and low-logic. |
| D-P13 | Platform endpoints are use-case/read-model oriented, aggregated to limit calls per page visit, not page-layout-specific. | Mobile uses mostly different endpoints/use cases; little overlap with web is expected. Measure page-level call budgets during interface drafting. |
| D-P14 | Spring Modulith is the intended module-boundary approach for `platform`. | Verify Spring Boot/Java compatibility. Modules own their tables/data; cross-module access goes through public interfaces or deliberate read models. Events/outbox are for side effects, not simple reads. |
| D-P15 | Assets remain owned by `platform`; public asset/document routing through `web` is open for discussion. Document legacy fallback is temporary and will be removed later. | Preserve stable public URLs, caching, variants, private-document rules and DB/media backup consistency. |
| D-P16 | `standards`/`handbook` is a separate lightweight project for templates, `AGENTS.md`, ADR/work-register conventions, verification/release/security rules and the project map. `design` owns design language/tokens/docs/identity/reference site. | Standards are guidelines first; tooling should help projects comply, not restrict them. Design is not a universal component library; exports may evolve later. |
| D-P17 | Static/legal pages must remain available from `web` alone where possible. If `platform` is unavailable, dynamic content is not displayed and web shows its degraded state. | Document the degraded UX in design; use timeouts/circuit breakers so SSR fails fast rather than hanging. |
| D-P18 | `platform` uses versioned templates, structured error contracts, transactional boundaries/outbox, platform-issued tokens and explicit asset URLs. | Workaround risks are design inputs, not afterthoughts: templates, validation, transactions, sessions, degraded mode, schema freeze, asset URLs, version/error evolution, project isolation and event/outbox cleanup. |
| D-P19 | Interface contract and inventory come before implementation. The first contract is derived from current TanStack database usage. | Start with A1/A3/A5/A7, candidate endpoints and three vertical slices; do not start domain migration before the contract gate. |

**Remaining open decisions** are listed in section 12. Close them at the phase gates shown there.

---

## 1. Target state

| Project | Owns | Does not own |
| --- | --- | --- |
| `design` | Design language, tokens, docs, identity, reference site, UI framework/guidance | Application code, forced component library |
| `standards` / `handbook` | Project taxonomy, repo/agent templates, ADR/work-register conventions, verification/release/security rules, project map | Product logic or runtime services |
| `platform` | Domain rules, use cases, validation, transactions, auth/sessions, content, assets, messaging/queue, notifications, templates, analytics, database schema/migrations, OpenAPI contract, cleanup jobs | Browser UI, visual/flow state, site-specific UI copy |
| `web` | TanStack public sites and Studio, SSR/BFF, routing, UI, accessibility, client/visual/flow state, contract validation, UI/error/validation translations, minimal caching, degraded mode | Database access, domain rules, secrets, session store, platform templates |
| `infrastructure` | Hosts, Ansible, Caddy, monitoring, backups, secrets, image pinning, deploy workflows, environment manifest | Application logic, schema definitions |
| `mobile` (later) | Android/personal client consuming platform API | Database access or domain rules |
| `study`, `cv` | Independent personal/local projects following standards/design guidance; platform use only if a real multi-machine need exists | Forced platform modules |

`database` is **not** a separate repository. Schema, migrations, repositories and integration tests live inside `platform`.

### Target dependency direction

```text
browser ──> web (TanStack SSR/BFF) ──> platform /api/v1 (OpenAPI) ──> PostgreSQL
mobile ───────────────────────────────> platform public API
study/cv ──> standards/design guidance; platform only where a client need exists

infrastructure ──> deploys immutable platform and web images via an environment manifest
design / standards ──> guidelines, tokens/docs and project conventions consumed by projects
```

- `web` never receives database credentials or connects to PostgreSQL after the split.
- `platform` never renders browser UI or depends on `web` code.
- `platform` owns public/authenticated APIs; browser web traffic goes through TanStack.
- `infrastructure` pins image tags and runs migrations through the platform migration command; it does not import application source code.
- Cross-project contracts are explicit: OpenAPI, error/validation contract, template contract, image/env contract, asset URL contract and versioned design/token artifacts when they exist.

---

## 2. Non-negotiable constraints

1. **Database integrity and security first.** Existing transaction, row-lock, idempotency and constraint behaviour must be preserved or deliberately redesigned with tests.
2. **Platform-only runtime database access after the split.** No shared DB packages, no Drizzle schemas in `web`. Backup/restore/monitoring/migrations are explicit exceptions with defined roles.
3. **Schema frozen through the split.** No schema redesign during behaviour migration. Urgent exceptions require: impossible to implement without persistence, additive/backward-compatible, tested from both old and new paths, documented.
4. **API is versioned and documented.** `/api/v1`; OpenAPI checked in and published; generated TS client for `web`; contract tests and breaking-change checks. Breaking changes require a new version; compatible additions are assessed per case.
5. **Structured errors and mandatory fallback.** Known errors have stable codes and structured details; unknown/new errors always have a safe fallback. Platform developer messages are English; user-facing translations stay in `web`.
6. **Versioned templates.** Platform-owned email/notification templates are versioned with their message/event contract; old endpoints keep resolving old template versions. Store rendered content or a compact snapshot so later template changes cannot rewrite history.
7. **Platform-issued sessions.** Platform owns session state and issues tokens; TanStack holds only the browser cookie and forwards the token. No TanStack session store.
8. **Static/legal pages stay in `web`.** Degraded mode shows only what web can serve on its own; dynamic platform content is unavailable and clearly disclosed.
9. **Module ownership and shared-data rules.** Spring Modulith modules own their tables; no cross-module repository access. Shared data access is explicit and tested.
10. **No big-bang cutover.** Translate features step by step; check behaviour after each slice; keep `apps` deployable until the split checkpoint. No split release before web/platform are separated and implemented.
11. **Agents work to explicit work packages.** Every work package has goal, scope, inputs, deliverables, acceptance checks and stop conditions. No agent invents scope or edits another package’s files without coordination.
12. **Documentation moves with behaviour.** Update the owning page/README/ADR in the same change. The interface contract and workaround risk register are living artifacts.
13. **Standards are minimal and evolvable.** Guidelines first; tooling helps without becoming restrictive. Design guidance evolves without forcing a universal component layer.

---

## 3. Phase overview

| Phase | Goal | Exit gate |
| --- | --- | --- |
| 0. Setup | Establish plan, standards/taxonomy baseline, registers and agent rules | Plan accepted; standards/handbook skeleton and work registers linked; no production code changed |
| 1. Inventory & interface contract | Map current TanStack DB usage, services, schema, auth, assets, email and candidate endpoints; draft the platform/web contract and spike risky flows | A1/A3/A5/A7 complete; candidate endpoints mapped; contract v0 accepted; three vertical spikes pass; risk register ranked |
| 2. Target architecture & ADRs | Finalize platform modules (Spring Modulith), API/error/template/session/asset/degraded contracts, repo/CI/local-dev plan, migration execution decision | ADRs accepted; OpenAPI/client/template/error/session contracts drafted; module map and ownership matrix reviewed; phase 3–4 WPs written |
| 3. Platform foundation | One Spring Boot modular monolith with merged services, database ownership, auth foundation, `/api/v1` skeleton and contract tests | Platform builds/tests independently; Spring Modulith verification passes; schema unchanged; OpenAPI/client proof works; old services still live |
| 4. Domain migration slices | Translate TanStack server/domain/data behaviour into platform slice by slice, checking behaviour after each step | Each slice has parity tests, web switched to platform API, old code removed, no DB access left in web for that domain; schema frozen |
| 5. Web extraction & split checkpoint | Extract `web` repo with thin TanStack apps, generated client, token/cookie flow, static/legal pages and degraded mode; release only after separation is implemented | Web runs against platform only; no DB credentials/secrets; E2E/SEO/accessibility parity passes; split release verified; `apps` retained as rollback |
| 6. Schema cleanup | Separate later project to clean/redesign schema after the split checkpoint | Restore drill complete; expand/backfill/contract or rehearsed migration; reconciliation verified; rollback/restore documented |
| 7. Infrastructure evolution | Separate deployment repo/workflows, environment manifest, backup/restore/monitoring contracts, later hardware | Deploy pipeline pins images, triggers platform migrations, has rollback/environment separation; backup and restore verified |
| 8. Decommission & future | Archive `apps`, retire old roles/secrets, evolve design/standards, start mobile and other projects | `apps` archived; all live projects independent; mobile consumes documented API; old roles revoked |

---

## 4. Phase 0 — Setup (short)

**Goal:** make the programme executable and auditable before assessment and implementation.

Deliverables:

- This plan linked from `documentation/work/README.md`.
- A minimal `standards`/handbook skeleton: project taxonomy, repo template, `AGENTS.md`/README/ADR/work-register conventions, verification/release/security rules and the workspace map.
- A decision register/ADR area in `platform` (and one in `web` once created). Existing `documentation/reference/decisions.md` remains the source until repos split.
- A risk register with owners and review cadence (weekly or per phase gate), including the workaround-risk list.
- Work-package board with one agent per package or non-overlapping packages in parallel.
- Repository naming and ownership decision: `standards`, `design`, `platform`, `web`, `infrastructure`, `mobile`; archive `apps` only at the end. `study`/`cv` stay independent projects unless a multi-machine need pulls them into platform.
- Branch/worktree convention for agents: one worktree/branch per work package; no cross-package edits without an explicit dependency note.
- Workspace/local-dev approach for multiple repos: one-command local stack, seeded dev data, shared E2E/contract harness.

**Gate:** owner accepts this plan and the work-package list. A phase gate is closed only by explicit owner sign-off recorded in the plan/assessment index; agents prepare evidence but do not approve gates.

---

## 5. Phase 1 — Inventory & interface contract (interface-first)

**Goal:** remove unknowns before moving code. Every current capability, data touch and runtime dependency gets an owner in the target state, and the platform/web interface is derived from current TanStack database usage.

### 5.1 Interface-first inventory

Start with the interface-critical subset, not all ten packages in parallel:

1. **A1 — Web server surface inventory** (routes/loaders/server functions/actions/forms/uploads).
2. **A3 — Database usage inventory** (tables/queries/writes/transactions/locks/retention per use case).
3. **A5 — Auth, session and cross-cutting flows** (cookies, roles, CSRF/CORS, rate limits, uploads, email/queue, notifications, errors).
4. **A7 — API/contract assessment** (read models, error codes, validation metadata, versioning, templates, caching/degraded behavior, generated client tooling).

A2/A6 support these. A4/A8/A9/A10 follow or run in parallel once the interface shape is clear. A11/A12 turn the inventory into the contract and workaround-risk register.

Each package produces a Markdown/CSV artifact in a shared `assessment/` area (in `apps` or a temporary planning branch) and has an explicit "unmapped items" list that must reach zero. Inventories are taken against **one named commit or tag** (currently production `2026.12.21.3`, V017 schema), recorded in `assessment/README.md`; work in flight either lands before that snapshot or is listed as explicitly excluded. Never inventory a moving working tree.

| ID | Work package | Goal / deliverables | Acceptance |
| --- | --- | --- | --- |
| A1 | **Web server surface inventory** | Every TanStack route, loader, server function, server route, form action, upload flow, query and client fetch. For each: site, auth requirement, inputs/outputs, validation, DB tables/queries, external service calls, side effects, idempotency, current tests, proposed platform endpoint/read model. | No server function or route unclassified; CSV/table complete; each row has target owner (`platform` endpoint, web presentation, or web-only) |
| A2 | **Java services inventory** | For `shared`, `identity`, `messaging`, `assets`: endpoints, DTOs, auth, config/env vars, storage/SMTP, database objects, scheduled/background work, health, tests, Docker/build shape. | Every endpoint and configuration item mapped to consolidated platform module; duplication with TanStack logic identified |
| A3 | **Database usage & schema inventory** | All schemas/tables/views/constraints/indexes/roles/grants/RLS, migration history (V001–V017), row counts/data classes/PII, cross-schema references, retention/housekeeping, backup/restore, production state and live data. Per-use-case read/write/transaction map. | Full data dictionary + dependency graph; table ownership and migration constraints documented; schema-freeze exceptions identified; production restore-drill prerequisite recorded |
| A4 | **Shared package & dependency map** | Every `web/packages/*` package: who imports it, domain vs UI vs client concern, what moves to platform, what becomes generated contract/client, what stays in web; external dependency versions and licenses. | Each package has a disposition (`platform`, `web`, `generated`, `retire`, `design`/`standards`); no ambiguous ownership |
| A5 | **Auth, session & cross-cutting flows** | Current sign-in/session cookies, role checks, service-to-service tokens, CSRF/CORS, public form anti-abuse, idempotency keys, upload limits, email/queue, notifications, error shapes, rate limits, request IDs. Target token/cookie/session and degraded-mode flows. | Flow diagrams + options assessment for every cross-cutting contract; recommended option per flow; no implementation yet |
| A6 | **Infrastructure & operations inventory** | Containers/images/ports, Caddy routes, systemd/Quadlet units, env vars/secrets, volumes, backups, housekeeping, monitoring/alerts, deploy workflows/tags, local compose, host/hardware constraints. | Complete env/secret/route/deploy matrix; items marked `infrastructure`, `platform` or `web` owner; no secret values in artifacts |
| A7 | **API & tooling assessment** | OpenAPI generation options in Spring Boot (springdoc), versioning/compatibility rules, breaking-change check, generated TS client tooling, contract tests, error envelope/codes, validation metadata, pagination, uploads/media URLs, template versioning, auth modes for web/SSR/mobile, page call budgets. | Short ADR with chosen tools and a spike proof (spec generated, client generated, one read + one mutation + error handling works) |
| A8 | **Target schema & domain model assessment (later)** | Domain boundaries, site/project scoping, table ownership, naming/ID/time conventions, archive/delete, constraints, indexes, audit, retention/PII, queue/outbox, search/analytics. Propose target schemas and mapping from current tables. | Reviewed target ERD/schema outline + table mapping; open schema decisions listed for owner; starts only after split checkpoint |
| A9 | **Risk register & test baseline** | Consolidate risks including workaround risks; record current verification commands/results; define parity test strategy (integration, contract, browser, print/PDF, mail, uploads, concurrency). | Risk register ranked; baseline checks reproducible; parity strategy accepted |
| A10 | **Repo split & developer workflow assessment** | Git history extraction (`git filter-repo`/subtree), package/lockfile ownership, docs split, CI path/tag strategy, local dev setup with multiple repos, release/tag conventions, environment manifest, agent worktree conventions. | ADR/checklist for creating `platform`, `web`, `standards`, `infrastructure`; history preserved; local dev path validated on paper |
| A11 | **Platform/web interface contract & candidate endpoints** | Turn A1/A3/A5/A7 into candidate endpoints/read models, request/response shapes, error codes, validation metadata, transaction/outbox boundaries, template versions, auth/token flow, caching/degraded behavior and page call budgets. | Candidate endpoint CSV + contract v0; every current server function classified; contract review with owner; no implementation until accepted |
| A12 | **Workaround-risk register & design** | Explicitly design for templates, validation/errors, transactions/outbox, session/token, degraded mode, schema freeze/dual access, asset URLs, version/error evolution, multi-project isolation, Modulith event/outbox cleanup, cross-repo agent workflow. | Each risk has design decision, owner, test/spike and stop condition |

### 5.2 Interface contract first

Before platform implementation, produce a small contract set from the current system:

- **Candidate endpoint inventory:** method/path/use case, consumer, auth/role/project scope, inputs/validation, response/read model, tables, transaction/locks/idempotency, side effects, errors, templates, asset URLs, caching/degraded behavior, call budget, version notes.
- **Read-model rules:** aggregated per use case, not page layout; share only where consumers genuinely overlap; limit calls per page.
- **Error contract:** stable codes, field/path/parameters, request ID, optional English developer message, mandatory fallback, generic unexpected-error shape; versioning/compatibility rules for new codes and enums.
- **Validation contract:** platform is the rule source; web derives UX rules from the contract; platform-only/async checks disclosed by clear error codes.
- **Session/token contract:** platform-issued opaque token, TanStack cookie, forwarding, logout/revocation, CSRF, anonymous public flows, mobile path.
- **Template contract:** versioned template key/fields, locale, rendering/snapshot policy, preview/test, escaping/security, abuse limits, retention.
- **Asset/document contract:** upload, variants, metadata, public/private URLs, caching, deletion/usage rules, legacy fallback removal.
- **Degraded-mode contract:** static/legal pages stay available; dynamic content unavailable; fail-fast/timeouts/circuit breakers; user-visible degraded state.
- **Versioning/deprecation contract:** major versioning, compatible additions, error/enum policy, consumer inventory, deprecation window, generated client policy.

Start with **three vertical slices** to validate the contract format before scaling the inventory:

1. One aggregated SSR read page (content + assets + metadata).
2. One transactional public form with validation, idempotency, concurrency and email/notification/template.
3. One Studio/asset/document flow with auth/token, upload, alt/usage checks, deletion and public document URL.

### 5.3 Inventory table requirements

Every inventory artifact must include a stable ID, current path/name, description, owner/target project, target module/endpoint, risk notes and status. Minimum columns:

- **Server functions/routes:** `ID | Site | Route/file | Kind (loader/query/mutation/action/upload/SSR) | Auth/role | Inputs | Validation | DB tables/queries | Transactions/locks | External calls | Side effects | Idempotency | Errors | Templates | Current tests | Target platform endpoint or web-only | Notes`
- **Service endpoints:** `ID | Service | Method+path | Auth | Request/response | DB/storage/SMTP | Config/env | Background behaviour | Target module | Notes`
- **Tables:** `Schema.table | Purpose | Owner module (target) | Columns/PK/FKs | Constraints/indexes | PII/retention | Writers/readers | Row estimate | Transition ownership | Migration decision | Notes`
- **Packages:** `Package | Imports from | Imported by | Concern | Disposition | Target repo | Notes`
- **Secrets/env:** `Name | Consumer | Source (vault/env) | Target repo/owner | Rotation/retention | Notes` (never record values)
- **Candidate endpoints:** `Endpoint ID | Method/path | Use case | Consumer | Auth/role/project | Inputs | Response/read model | Validation/errors | Transaction/idempotency | Side effects/templates | Assets | Cache/degraded | Call budget | Version/deprecation | Source IDs | Notes`

### 5.4 Assessment exit gate

All of the following must be true before Phase 2 implementation decisions are final:

- A1/A3/A5/A7 reviewed; A11 contract v0 accepted; every item has a target owner.
- Zero unclassified server functions/routes and zero unclassified database writes.
- Candidate endpoints mapped with transaction, error, validation, template, asset and degraded-mode behavior.
- Three vertical spikes pass (read page, transactional form, Studio/asset flow) and expose no unresolved contract blocker.
- Production database state, live data and restore-drill status confirmed; schema freeze exceptions process agreed.
- Risk register has mitigations and owners; no open P0 unknown; workaround-risk register has design/test owners.
- Work packages for Phase 3–4 written in the agent-ready format (section 10).

### 5.5 Artifact layout and rules

All assessment artifacts live under `assessment/` until the repos split:

```text
assessment/
  README.md            # index, snapshot commit/tag, WP status, open decisions, unmapped counts
  A1-web-surface.md    # narrative, method, decisions
  A1-web-surface.csv   # machine-readable inventory
  A2-java-services.md
  A3-database.md
  A5-auth-cross-cutting.md
  A7-api-tooling.md
  A11-interface-contract.md
  A11-endpoint-candidates.csv
  A12-workaround-risks.md
  ...
```

Each artifact ends with: **Unmapped items** (must be `0` or explicitly deferred by the owner), **Risks found**, **Open decisions**, **Sources read**. Artifacts never contain secrets or production personal data — schema names, counts and paths only. A finding that changes scope or risk goes into the register in the same change, not into a footnote.

---

## 6. Phase 2 — Target architecture & contracts

**Goal:** turn assessment findings into accepted ADRs and concrete interfaces before implementation.

### 6.1 Platform shape (Java / Spring Boot + Spring Modulith)

- One Spring Boot application, one deployable, one database ownership boundary, one shared multi-project deployment.
- Use **Spring Modulith** for module boundaries and verification after confirming Spring Boot 4.1 / Java 25 compatibility. Start with a module map and `ApplicationModules.verify()` in the walking skeleton.
- Pragmatic module structure by domain/feature: `identity`, `assets`, `messaging`, `notifications`, `content`, `submissions`, `analytics`, `reporting`, `shared` and project-specific modules only where genuinely platform-owned.
- Modules own their tables and data; no cross-module repository/table access. Cross-module reads go through the owning module’s public interface or a deliberate read model. Shared-data rules and table-ownership matrix are mandatory.
- Use Modulith event publication/outbox for transactional side effects (email, notifications, queue) where it earns its keep; do not turn simple synchronous reads into event chains. Plan cleanup/retention of event publication rows.
- Clean Spring Boot practices: constructor injection, immutable DTOs, `@Transactional` at use-case boundaries, Bean Validation at API boundary, explicit exception handling (`ProblemDetail`/error envelope), Flyway migrations, profile-based config, Actuator health, integration tests with real PostgreSQL.
- Decide persistence approach in an ADR (Spring Data JPA vs JdbcClient/jOOQ; keep it consistent with existing Java services and reporting/query needs). Avoid over-modularisation and ceremony.

### 6.2 API contract (versioned, OpenAPI)

- Base path `/api/v1`; browser web traffic goes through TanStack; platform exposes public/authenticated APIs for other clients when needed.
- Endpoints are use-case/read-model oriented and aggregated to limit calls per page; not page-layout endpoints. Mobile mostly uses different use cases; share only real overlap.
- Springdoc generates OpenAPI 3.1; spec is checked in and served; CI checks for breaking changes; generated TypeScript client is consumed by `web` (generated in web CI from checked-in spec unless decided otherwise).
- Decide code-first vs contract-first in an ADR (code-first recommended for Spring Boot).
- Standard response/error envelope, request IDs, pagination, filtering, sorting, validation errors, authentication errors, rate-limit responses, idempotency keys, version/deprecation metadata.
- Versioning/compatibility rules: breaking changes require a new version; optional fields/additive endpoints assessed per case; new error codes allowed with mandatory client fallback; enum changes only if minor/low-logic; fast deprecation with a window and consumer inventory.
- API docs published with auth instructions, permissions, idempotency and error behavior; page call budgets and degraded-mode behavior documented per read endpoint.

### 6.3 Cross-cutting contract decisions (must precede implementation)

Produce an ADR per area with options considered, chosen option and consequences:

- **Authentication & sessions:** platform owns session state and issues opaque tokens; TanStack holds the `__Host-` cookie, forwards the token, has no session store; CSRF at TanStack; logout/revocation/role changes in platform; anonymous public forms; service-to-service auth; mobile bearer/token path.
- **CORS / CSRF / security headers:** browser only calls web same-origin; internal web→platform calls; which public API endpoints exist for other clients; preflight, cookie rules, CSP/security headers ownership.
- **Validation, errors & translations:** platform owns validation rules and structured error codes; web derives UX validation from contract and owns UI/validation/error translations; platform messages English/developer-facing; fallback mandatory; generic unexpected error shape; versioning of error codes/enums.
- **Templates & notifications:** platform owns versioned email/notification templates and localized content; template key/version, field schema, rendering/snapshot policy, preview/test sends, escaping/SSTI prevention, per-project branding, unsubscribe/footer, abuse limits, retention/deprecation.
- **Uploads & assets:** multipart flow, size/type limits, storage, image variants, alt metadata, public URLs/media routing (through web vs direct — open), caching, private-document rules, deletion/cleanup, upload idempotency, DB/media backup consistency.
- **Public submissions:** idempotency keys, honeypot/anti-abuse, rate limiting, transaction boundaries, stock/donation row locks, notification/email/template side effects, outbox/failure semantics.
- **Email/queue/messaging:** queue transport, retries, delivery status, unsubscribe headers, dev Mailpit, platform ownership, outbox/event cleanup.
- **Caching/SSR/degraded mode:** server-side fetch from web to platform, minimal caching, cache headers, timeouts/circuit breakers, static/legal pages, failure/degraded UX, SEO/metadata.
- **Analytics/notifications:** beacon ingestion, anonymous counters, account inbox, retention.
- **Shared data & multi-project isolation:** identity/project scoping, roles, shared tables, cross-module read models, audit/retention per project.
- **Versioning & compatibility:** API deprecation, client generation, contract tests, consumer inventory, mobile support policy.

### 6.4 Database strategy and schema checkpoint

- `platform` owns the database and takes over the existing Flyway migration history from V017. Schema, migrations, repositories and integration tests live inside `platform`.
- The schema stays unchanged through the split. No clean-schema redesign during behaviour migration; schema cleanup is a separate project after the split checkpoint.
- Tenancy: keep the current shared schema/site scoping initially; revisit per-project schemas only after real multi-project needs are known. Shared data rules and project scoping must be explicit.
- Migration execution/roles are an open decision: platform owns migration files; infrastructure or a platform one-shot command triggers them; migration credentials are a separate role; backup/restore/monitoring roles are explicit exceptions; cleanup/retention runs inside platform.
- Live production data exists (legacy import done). Reset/re-baseline is not an option. Restore drill is a prerequisite before database cutover/schema cleanup. Future schema changes use expand/backfill/contract with rehearsed migrations, reconciliation and rollback/restore documentation.

### 6.5 Web boundary

- `web` owns TanStack apps (all public sites + Studio), visual/flow state, routing, SSR/BFF, metadata/SEO, accessibility, generated API client, contract validation, UI/validation/error translations, minimal caching and degraded-mode UI.
- No domain logic, no DB packages, no secrets, no session store. Browser only calls web; web calls platform with the platform-issued token and aggregates page data.
- Static/legal pages remain static in web where possible. When platform is unavailable, dynamic content is not displayed; web serves its static/degraded state and clearly discloses degradation.
- Validate interface contract at web boundaries (generated schema/contract validation) to catch drift early; do not duplicate business validation.
- Decide repo layout and package ownership (`contracts` generated client, `ui`, `i18n`, site packages); site-specific wording/layout/branding stay in the site.

### 6.6 Infrastructure, repo and standards boundary

- Image contracts, tag format (`vMAJOR.MINOR.PATCH` semantic versioning, not date tags), env contract, migration execution trigger, environment manifest pinning exact `platform`/`web` images per environment.
- CI split: per-repo workflows/tags; during transition web+platform release together; after split checkpoint independent releases with backward-compatible API.
- Local dev: workspace manifest/small workspace repo with one-command stack for `web` + `platform` + Postgres + Mailpit, seeded dev data, shared E2E/contract harness; no production data.
- Standards/handbook stays minimal: taxonomy, templates, AGENTS/README/ADR/work-register conventions, verification/release/security rules, workspace map; tools help rather than restrict.
- Design remains independent: guidelines first, tokens/docs/reference site; exports may evolve later; not a forced component library. Some visual drift is acceptable while design evolves.
- Docs split and cross-repo links; global decisions/architecture in standards/handbook with a global index, local README/AGENTS per repo.

**Gate:** ADRs accepted for platform shape/Modulith, persistence, API/OpenAPI/client generation, auth/session/token, validation/error/translation, templates, uploads/assets, submissions/idempotency, degraded mode, schema freeze/cleanup, migration execution/backup/monitoring exceptions, repo/CI/local-dev split and standards/design boundaries. Phase 3 work packages written.

---

## 7. Phase 3 — Platform foundation

**Goal:** one runnable Spring Boot platform owning services, database and API foundation, with the current schema unchanged.

Steps:

1. Create `platform` repo (history via `git filter-repo`/subtree from relevant paths; keep `apps` untouched and deployable).
2. Create Spring Boot application skeleton: Spring Modulith module map, config profiles, Flyway, PostgreSQL, health/actuator, test setup (Testcontainers or CI Postgres), Dockerfile, README/AGENTS, module verification test.
3. Consolidate `identity`, `messaging`, `assets` and `shared` into the single platform; preserve behaviour with ported tests; remove inter-service HTTP hops where modules can call each other in-process.
4. Take over existing Flyway migration history at V017 without schema redesign; set up runtime vs migration DB roles; integration tests apply migrations from zero.
5. Implement auth/session/token foundation and cross-cutting infrastructure (error envelope, validation contract, request IDs, OpenAPI, versioned `/api/v1`, template skeleton, outbox/events where justified).
6. Expose existing service capabilities through `/api/v1` endpoints and contract tests; publish OpenAPI and generated TS client proof; implement first vertical-slice read/mutation endpoints.
7. Verify standalone deployment locally/CI; do not switch `web` traffic yet.

**Gate:** platform builds/tests; Spring Modulith verification passes; all legacy service functionality has an owner and passing tests; schema remains V017-compatible; OpenAPI/client generation works; platform deploy artifact exists.

---

## 8. Phase 4 — Domain migration slices

Translate domain logic and database access from TanStack into platform in vertical slices. Each slice is a separately delegable work package with endpoint parity, behaviour checks and rollback. This is a local step-by-step translation: check behaviour after each feature/slice.

Suggested order (adjust after inventory; dependencies may allow parallel work):

1. **Identity, accounts, roles, sessions, audit** — foundation for Studio and permissions.
2. **Assets** — image/document upload, storage, variants, alt text, public metadata; content depends on it.
3. **Messaging, queue, delivery, notifications** — outbound side effects, templates, inbox/preferences.
4. **Content domains per site** — read APIs/read models first (public SSR/content), then admin CRUD; move site data packages/repositories/validation.
5. **Public submissions** — inquiry, reservation, donation commitment, review, newsletter flows: transactions, row locks, idempotency, notifications/email/templates; highest-risk slice, dedicated concurrency tests.
6. **Studio administration & reporting** — accounts UI APIs, delivery history, audit, notification preferences, traffic/analytics.

Rules for every slice:

- Write endpoint spec and OpenAPI annotations; define authorization, project scoping, validation/error behavior, transaction/outbox behavior and call budget.
- Implement platform use cases/repositories with integration tests against fresh PostgreSQL; preserve transaction, lock and idempotency behavior.
- Port existing unit/integration tests and add parity tests comparing old and new behaviour on shared fixtures; check user-visible behaviour after each slice.
- Switch `web` callers to the generated API client behind a route/feature boundary; keep old path temporarily where needed for rollback.
- During transition both sides may write, but **each table/use case has one write owner at a time**; if both must write the same table, shared invariants and tests are explicit. Schema stays frozen; urgent exceptions follow the exception rule.
- Remove the TanStack server function/DB code and data package pieces once verified.
- Update docs and inventory status; no slice is done while direct DB access or duplicate domain logic remains for that slice.
- Do not make a split release until web/platform are separated and properly implemented.

**Gate per slice:** API contract published; integration/contract tests pass; browser/E2E tests pass; no DB access left in web for that domain; rollback noted; docs updated.

---

## 9. Phase 5–8 — Web extraction, schema cleanup, infrastructure, decommission

### Phase 5 — `web` repo and split checkpoint

- Extract TanStack apps and UI/i18n packages into `web`; remove services/database/ansible/infrastructure/docs that belong elsewhere.
- Consume generated API client; implement SSR fetch, platform-issued token/cookie forwarding, auth/logout/revocation, static/legal pages and degraded mode; keep display formatting/accessibility/SEO.
- Remove all DB env vars/credentials; verify via config scan and network tests that web has no Postgres connection and no session store.
- Port/keep web tests; add browser E2E against platform; verify public pages/Studio, forms, documents, email/templates and accessibility with real platform.
- **Split checkpoint:** release only after web and platform are separated and properly implemented; schema unchanged; no user-facing behaviour change; keep `apps` as rollback target until stable.
- Archive `apps` only after the split release is verified stable.

### Phase 6 — Schema cleanup (separate project after split checkpoint)

- Confirm production data state and choose expand/backfill/contract or rehearsed migration; restore drill must be complete first.
- Design target schema/domain model, table ownership, conventions, archive/delete, constraints, indexes, audit, retention/PII, queue/outbox, search/analytics.
- Rehearse migrations on a copy; reconcile row counts/checksums/business invariants; run platform integration/contract smoke tests.
- Switch runtime credentials to platform-only roles; retire old per-site/service roles; update housekeeping/backup/monitoring access; document rollback/restore.
- Verify PII retention and cleanup paths still work; cleanup jobs live in platform and are idempotent/observable.

### Phase 7 — Infrastructure evolution (later step)

- Move Ansible/infrastructure/deploy workflows/monitoring/backups/secrets to `infrastructure` with clear ownership; new hardware as needed.
- Define environment manifest pinning platform/web images and versions; stricter deployment guidelines, image pinning, environment separation, migration trigger, rollback, smoke checks, observability.
- App repos own Dockerfiles/build/tests; infra owns runtime config, secrets, Caddy, monitoring, backups, migration execution trigger and cleanup scheduling trigger.
- Keep current deploy working; validate the image/env/backup contract with a small pilot before full extraction; backup/restore/monitoring/migrations are explicit DB-access exceptions.

### Phase 8 — Decommission & future

- Archive `apps` after `web` + `platform` are live and stable; preserve history.
- Retire old Java services/DB roles/env vars/secrets.
- Start `mobile` against platform public `/api/v1` (personal todos/sync with web); no platform source sharing.
- Evolve `standards` and `design` gradually; `study`/`cv` stay independent unless a multi-machine/client need justifies platform use.

---

## 10. Agent delegation framework

### 10.1 Work-package template

Every delegated task must be written in this shape (short enough to read, precise enough to verify):

```markdown
## WP-<id> — <title>
**Phase / project:** <phase> / <repo>
**Goal:** <one or two sentences; what is true when done>
**Scope (in):** <explicit files/modules/endpoints>
**Out of scope:** <explicit exclusions>
**Inputs:** <docs/artifacts/files to read; assessment IDs>
**Constraints:** <ADRs, no DB in web, schema freeze, no secrets, no unrelated refactors, etc.>
**Deliverables:** <code, tests, docs, ADR, inventory updates>
**Acceptance checks:** <commands/tests + manual evidence>
**Dependencies / blockers:** <other WPs or decisions>
**Stop conditions / escalate:** <when to stop and ask>
**Report format:** changed files, checks run with results, risks, follow-ups
```

### 10.2 Agent rules

- Read `AGENTS.md` and the owning docs before editing; one work package per branch/worktree.
- Do not edit another package's files or uncommitted user changes; do not run destructive git/DB commands.
- No secrets in code/docs/logs; no production data in dev.
- Schema is frozen during the split; no new migration unless the urgent-exception rule is met and the owner approves.
- No direct DB access, session store or domain logic may be added to `web`.
- Platform error messages are English/developer-facing; UI/validation/error translations stay in web; templates are versioned and owned by platform.
- Run the exact verification commands for the repo; report failures instead of hiding them.
- Record new decisions as ADRs; update inventory/status, workaround-risk register and docs in the same change.
- If a contract/security/auth decision is unresolved, stop and return a proposal — do not invent one.

### 10.3 Work-package backlog (initial)

**Assessment WPs (start with the interface subset):** A1, A3, A5, A7 first; A2/A6 support; A11 interface contract/candidate endpoints; A12 workaround-risk register; A4/A8/A9/A10 follow or run in parallel. A8 target schema starts after the split checkpoint.

**Implementation WPs (created after Phase 2 gate):**

- WP-S01 standards/handbook minimal skeleton and workspace map
- WP-P01 platform repo skeleton, Spring Modulith, build, Flyway history takeover, Testcontainers/CI, Dockerfile, README/AGENTS
- WP-P02 consolidate identity + shared
- WP-P03 consolidate messaging/queue + templates + notifications foundation
- WP-P04 consolidate assets
- WP-P05 runtime/migration DB roles, backup/monitoring access contract and migration test harness (schema unchanged)
- WP-P06 auth/session/token + validation/error/OpenAPI/template foundation
- WP-P07..P12 domain slices (identity/accounts/audit; assets; messaging/notifications; content; public submissions; Studio/reporting)
- WP-W01 web repo extraction and config cleanup (after platform slices are ready)
- WP-W02 generated API client + SSR/token/cookie integration + static/degraded pages
- WP-W03..W08 per-slice web switch and removal of TanStack DB/server logic
- WP-D01 schema cleanup design/rehearsal, WP-D02 schema cutover and role revocation (after split checkpoint)
- WP-I01 infrastructure repo extraction (later), WP-I02 deploy workflows/manifest/pinning/hardening
- WP-M01 mobile repo later

Each implementation WP must reference its assessment IDs, target ADRs and relevant workaround risks.

### 10.4 Work-package ready / done

A work package is **ready** to delegate only when:

- phase, project, goal and scope paths are explicit, and out-of-scope is stated;
- inputs exist and are linked (docs, assessment IDs, ADRs, contract v0);
- acceptance checks are exact commands or named evidence;
- dependencies are resolved or explicitly marked as blockers;
- no unresolved contract/security decision is hidden inside the task.

It is **done** only when:

- deliverables exist and the acceptance checks have been run with recorded results;
- inventory status and owning docs/ADRs are updated in the same change;
- risks, open decisions and follow-ups are recorded;
- the report lists changed files, checks, failures and anything left undone.

### 10.5 Example: WP-A1 (web server surface inventory)

```markdown
## WP-A1 — Web server surface inventory
**Phase / project:** 1 / apps (assessment/)
**Goal:** Produce a complete, classified inventory of every TanStack server-side surface so no domain logic or database access is left behind when `web` is extracted.
**Scope (in):** `web/sites/**`, `web/packages/**` — routes, loaders, server functions, server routes, form actions, upload flows, queries and server-side fetches; artifact `assessment/A1-web-surface.md` + `.csv`.
**Out of scope:** changing code, designing endpoints, schema changes, infrastructure.
**Inputs:** plan sections 5.1–5.5; `documentation/architecture/subsystems/web-apps.md`; snapshot commit recorded in `assessment/README.md`.
**Constraints:** read-only; no secrets or production data in artifacts; classify against the snapshot commit only; do not guess — mark unknown as unmapped.
**Deliverables:** Markdown narrative (method, counts, patterns), CSV inventory with the required columns, unmapped list, risks and open decisions.
**Acceptance checks:** every route/server function has a row; CSV parses; counts in Markdown match CSV; unmapped items are `0` or explicitly deferred; spot-check by a second agent finds no missing surface.
**Dependencies / blockers:** Phase 0 acceptance; snapshot commit.
**Stop conditions / escalate:** a surface cannot be classified as platform or web-only; a DB write has no clear owner; inventory scope grows beyond the snapshot.
**Report format:** artifact paths, counts, checks run, risks, follow-ups.
```

---

## 11. Risk register

| ID | Risk | Impact | Mitigation | Owner / gate |
| --- | --- | --- | --- | --- |
| R1 | Schema cleanup/redesign loses or changes data semantics | Critical | A3 data dictionary; schema frozen through split; separate later schema project; dual-run/rehearsal; row/checksum reconciliation; backup+restore drill | Phase 6 gate |
| R2 | Transaction/locking/idempotency regressions (stock, donations, submissions) | Critical | Port concurrency tests; dedicated submission slice; parity tests; code review of `@Transactional`/outbox boundaries; behaviour checks after each step | Phase 4 gate |
| R3 | Auth/session/token/CORS/CSRF breakage across Studio/public/mobile | High | A5 ADR; token/session spike before implementation; browser E2E; cookie/CORS/CSRF matrix tests; opaque token revocation tests | Phase 2/5 gates |
| R4 | Web keeps hidden DB access, session state or domain logic (distributed monolith) | High | Inventory A1; remove DB packages/credentials; architecture tests/config scans; per-slice acceptance | Every slice |
| R5 | API contract drift/versioning mistakes | High | OpenAPI checked in; CI breaking-change check; generated client; contract tests; consumer inventory; deprecation policy | Phase 2–4 |
| R6 | Java rewrite/consolidation bugs | High | Preserve tests; port slice by slice; keep old service until parity; shared fixtures; avoid simultaneous rewrite | Phase 3–4 |
| R7 | Asset upload/image/alt/URL/caching regression | High | Port asset tests; fixture files; stable URL contract; storage path/migration rehearsal; upload/delete E2E; backup consistency | Phase 4/6 |
| R8 | Email/queue/notification/template regression | High | Mailpit/dev tests; delivery status tests; outbox/retry tests; template version/snapshot tests; notification inbox tests; abuse limits | Phase 4 |
| R9 | Production state differs from repository state (live data, roles) | High | Confirm via A3/A6; restore drill before DB cutover; never assume; backup/restore plan | Phase 1/6 gates |
| R10 | Multi-repo release coordination/rollback confusion | Medium | Versioned API; coordinated transition release; independent tags after checkpoint; deploy manifest; keep `apps` rollback; pin images | Phase 5–7 |
| R11 | Secrets/credentials leak or stale DB roles | High | No DB creds in web; explicit backup/monitoring/migration roles; secrets inventory (no values); rotate/revoke at cutover; vault ownership in infra | Phase 6–7 |
| R12 | SSR/SEO/performance regression from API hop | Medium | Measure page call budgets/latency; aggregate use-case read models; timeouts/circuit breakers; static/degraded fallback; smoke tests | Phase 5 |
| R13 | Assessment/implementation scope creep; migration fatigue | Medium | Gate discipline; timeboxed interface-first assessment; one slice at a time; no unrelated refactors; owner review | All phases |
| R14 | Agent drift or conflicting edits | Medium | Work-package template; one branch/worktree; file ownership; stop conditions; verification evidence; workspace map | All phases |
| R15 | Infrastructure split blocks deployment or diverges env | Medium | Keep current deploy working; image/env/manifest contract early; infrastructure phase last; rehearsal; explicit DB exceptions | Phase 7 |
| R16 | Template/translation ownership leaks or version drift | High | Platform-owned versioned templates; field schema/validation; rendered snapshot/abbreviation; UI/error copy in web; contract tests; security/preview/abuse limits | Phase 2/4 |
| R17 | Degraded mode breaks legal/static pages or shows broken SSR | High | Static/legal pages in web; explicit degraded UX in design; fail-fast timeouts/circuit breakers; outage tests | Phase 5 |
| R18 | Transition dual writes or urgent schema changes cause inconsistency | High | One write owner per table/use case; schema freeze; urgent exception rule; compatibility tests; rollback plan | Phase 4 |
| R19 | Multi-project identity/data isolation weakens because “mostly personal” | High | Project scoping in auth/queries; cross-project isolation tests; shared-data ownership rules; audit/retention per project | Phase 2/4 |
| R20 | Error-code/enum/validation changes break consumers | Medium | Mandatory fallback; generic unexpected-error shape; versioning rules; contract tests; consumer inventory; per-case additive assessment | Phase 2–4 |
| R21 | Spring Modulith events/outbox create hidden coupling or event table growth | Medium | Use events only for side effects; module verification; idempotent consumers; retention/cleanup for event rows; tests | Phase 3–4 |
| R22 | Local dev/agent workflow slows down across repos | Medium | Workspace manifest/one-command stack; standards templates; walking skeleton; reusable CI; measure setup/change time | Phase 0–5 |
| R23 | Shared platform runtime fate increases outage blast radius | Medium | Accept and document; backward-compatible releases; per-site smoke tests; degraded web; fast rollback; observability | Phase 5–7 |

---

## 12. Remaining open decisions

These are intentionally open and must be closed at the indicated gate:

1. **Platform persistence approach** — Spring Data JPA vs JdbcClient/jOOQ, module/package conventions. *Close before Phase 3.*
2. **OpenAPI generation/client tooling** — springdoc + generated TS client location (web CI vs committed) and breaking-change tool. *Close before Phase 3.*
3. **Session token implementation** — opaque platform token vs JWT for mobile, expiry/refresh/revocation, service-to-service exchange. *Close before Phase 3 auth spike.*
4. **Template system details** — template storage (resources vs DB), engine/security, version key format, snapshot/abbreviation format, preview/test workflow, locale/fallback. *Close before Phase 4 messaging slice.*
5. **Asset/media routing** — through web vs Caddy/direct platform; public/private URL and cache contract; backup/media consistency. *Close before Phase 4 assets slice.*
6. **Compatibility details** — exact rules for error codes, enums, optional fields, validation changes and deprecation window; mobile support policy. *Close before Phase 2 API gate.*
7. **Migration execution/roles** — who triggers platform migrations, migration role ownership, failure/rollback behavior, schema-freeze exception process. *Close before Phase 3/4.*
8. **Transition release topology** — exact meaning of “web + platform release together” during transition, write-ownership handoff per table/use case, rollback definition. *Close before Phase 4.*
9. **Standards contents and evolution** — minimal handbook templates/rules and how tooling helps without restricting; design export evolution. *Close before Phase 0 gate, evolve later.*
10. **Local dev/workspace tooling** — workspace repo vs manifest/scripts, clone/run/test/e2e flow, shared CI templates. *Close before Phase 0/3.*
11. **Performance budgets** — page call limits, SSR timeout/circuit-breaker thresholds, latency targets, degraded thresholds. *Close before Phase 5.*
12. **Multi-project isolation details** — project/tenant model, roles, shared identity/accounts, cross-project admin, audit/retention. *Close before onboarding any second project to platform.*
13. **Infrastructure extraction timing/hardware** — when to split, environment manifest format, backup/restore/monitoring/migration contracts, pilot project. *Close before Phase 7.*

---

## 13. Definition of done for the migration

- `standards`, `design`, `platform`, `web` and `infrastructure` exist with clear ownership; `apps` archived after the split is stable.
- `platform` owns all domain logic, database schema/migrations and runtime credentials; only explicit backup/restore/monitoring/migration roles have database access; cleanup jobs run inside platform.
- The platform/web split release is verified with the schema unchanged and no user-facing behaviour regression; web has no DB access, session store or domain logic.
- `/api/v1` is documented in OpenAPI, versioned, tested and consumed by generated clients; `web` and future `mobile` depend only on the contract; error/validation/template/asset/degraded/versioning contracts are documented and tested.
- Platform-owned templates are versioned and secure; UI/validation/error translations stay in web; static/legal pages work without platform; degraded mode is documented in design.
- Spring Modulith module boundaries, table ownership and shared-data rules are verified by tests.
- The later schema cleanup is live with verified data migration, runtime/migrator role separation, backups/restore, retention/cleanup and reconciliation evidence.
- `infrastructure` owns deployment, secrets, monitoring, backups and environment manifest with pinned images and documented rollback.
- Every former server function, service endpoint, table, role, job and secret has a recorded disposition; no unowned leftovers.
- All gates, tests, spikes and rollback rehearsals recorded; owner accepts final cutover.
